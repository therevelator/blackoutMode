package expo.modules.blemessaging

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattServer
import android.bluetooth.BluetoothGattServerCallback
import android.bluetooth.BluetoothGattService
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ParcelUuid
import android.util.Base64
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.UUID

private val SERVICE: UUID = UUID.fromString("7b1e0001-6c3a-4d2f-9b8e-b1ac0a7e0001")
private val INBOX: UUID = UUID.fromString("7b1e0002-6c3a-4d2f-9b8e-b1ac0a7e0001")
private val ID: UUID = UUID.fromString("7b1e0003-6c3a-4d2f-9b8e-b1ac0a7e0001")

private class SendJob(val chunks: ArrayDeque<ByteArray>, val promise: Promise)

/** A phone we connected to as central. */
private class Link(val device: BluetoothDevice) {
  var gatt: BluetoothGatt? = null
  var inbox: BluetoothGattCharacteristic? = null
  var peerId: String? = null
  var mtu = 23
  val queue = ArrayDeque<SendJob>()
  var writing = false
  val maxWrite get() = mtu - 3
}

/**
 * Every phone is both peripheral (GATT server + advertiser) and central (scanner + client).
 * All state is touched only on the main looper; Bluetooth callbacks hop onto it.
 */
@SuppressLint("MissingPermission")
class BleMessagingModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  private var myId = ""
  private var server: BluetoothGattServer? = null
  private var running = false
  private val links = HashMap<String, Link>()

  private val context: Context?
    get() = appContext.reactContext

  private val manager: BluetoothManager?
    get() = context?.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager

  private val adapter: BluetoothAdapter?
    get() = manager?.adapter

  override fun definition() = ModuleDefinition {
    Name("BleMessaging")

    Events("onPeer", "onPeerLost", "onChunk", "onState")

    Function("start") { id: String ->
      main.post { start(id) }
    }

    Function("stop") {
      main.post { stop() }
    }

    Function("state") {
      stateName()
    }

    Function("peers") {
      links.values.toList().mapNotNull { l ->
        val id = l.peerId ?: return@mapNotNull null
        if (l.inbox == null) null else mapOf("id" to id, "maxWrite" to l.maxWrite)
      }
    }

    AsyncFunction("send") { peerId: String, chunks: List<String>, promise: Promise ->
      main.post {
        val link = links.values.firstOrNull { it.peerId == peerId && it.inbox != null }
        if (link == null) {
          promise.reject("E_NO_PEER", "Peer not in range", null)
          return@post
        }
        val data = ArrayDeque(chunks.map { Base64.decode(it, Base64.NO_WRAP) })
        link.queue.addLast(SendJob(data, promise))
        pump(link)
      }
    }

    OnDestroy {
      main.post { stop() }
    }
  }

  private fun stateName(): String {
    val a = adapter ?: return "unsupported"
    return if (a.isEnabled) "on" else "off"
  }

  // ---- lifecycle ----

  private fun start(id: String) {
    myId = id
    val a = adapter
    sendEvent("onState", mapOf("state" to stateName()))
    if (a == null || !a.isEnabled) return
    if (running) return
    running = true
    try {
      openServer()
      advertise()
      scan()
    } catch (e: SecurityException) {
      running = false
      sendEvent("onState", mapOf("state" to "unauthorized"))
    }
  }

  private fun stop() {
    if (!running) return
    running = false
    try {
      adapter?.bluetoothLeScanner?.stopScan(scanCallback)
      adapter?.bluetoothLeAdvertiser?.stopAdvertising(advertiseCallback)
      for (l in links.values) {
        failAll(l, "stopped")
        l.gatt?.close()
      }
      server?.close()
    } catch (_: SecurityException) {
    }
    links.clear()
    server = null
  }

  // ---- peripheral side ----

  private fun openServer() {
    val m = manager ?: return
    val s = m.openGattServer(context, serverCallback) ?: return
    val service = BluetoothGattService(SERVICE, BluetoothGattService.SERVICE_TYPE_PRIMARY)
    service.addCharacteristic(
      BluetoothGattCharacteristic(
        INBOX,
        BluetoothGattCharacteristic.PROPERTY_WRITE,
        BluetoothGattCharacteristic.PERMISSION_WRITE,
      ),
    )
    service.addCharacteristic(
      BluetoothGattCharacteristic(ID, BluetoothGattCharacteristic.PROPERTY_READ, BluetoothGattCharacteristic.PERMISSION_READ),
    )
    s.addService(service)
    server = s
  }

  private fun advertise() {
    val adv = adapter?.bluetoothLeAdvertiser ?: return
    val settings = AdvertiseSettings.Builder()
      .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
      .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH)
      .setConnectable(true)
      .build()
    val data = AdvertiseData.Builder()
      .setIncludeDeviceName(false)
      .addServiceUuid(ParcelUuid(SERVICE))
      .build()
    adv.startAdvertising(settings, data, advertiseCallback)
  }

  private val advertiseCallback = object : AdvertiseCallback() {
    override fun onStartFailure(errorCode: Int) {
      main.post { sendEvent("onState", mapOf("state" to "advertise-failed-$errorCode")) }
    }
  }

  private val serverCallback = object : BluetoothGattServerCallback() {
    override fun onCharacteristicReadRequest(
      device: BluetoothDevice,
      requestId: Int,
      offset: Int,
      characteristic: BluetoothGattCharacteristic,
    ) {
      val value = if (characteristic.uuid == ID) myId.toByteArray(Charsets.UTF_8) else ByteArray(0)
      val part = if (offset < value.size) value.copyOfRange(offset, value.size) else ByteArray(0)
      try {
        server?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, offset, part)
      } catch (_: SecurityException) {
      }
    }

    override fun onCharacteristicWriteRequest(
      device: BluetoothDevice,
      requestId: Int,
      characteristic: BluetoothGattCharacteristic,
      preparedWrite: Boolean,
      responseNeeded: Boolean,
      offset: Int,
      value: ByteArray?,
    ) {
      if (characteristic.uuid == INBOX && value != null) {
        val b64 = Base64.encodeToString(value, Base64.NO_WRAP)
        main.post { sendEvent("onChunk", mapOf("link" to device.address, "data" to b64)) }
      }
      if (responseNeeded) {
        try {
          server?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, offset, null)
        } catch (_: SecurityException) {
        }
      }
    }
  }

  // ---- central side ----

  private fun scan() {
    val scanner = adapter?.bluetoothLeScanner ?: return
    val filters = listOf(ScanFilter.Builder().setServiceUuid(ParcelUuid(SERVICE)).build())
    val settings = ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build()
    scanner.startScan(filters, settings, scanCallback)
  }

  private val scanCallback = object : ScanCallback() {
    override fun onScanResult(callbackType: Int, result: ScanResult) {
      val device = result.device
      main.post { discovered(device) }
    }

    override fun onScanFailed(errorCode: Int) {
      main.post { sendEvent("onState", mapOf("state" to "scan-failed-$errorCode")) }
    }
  }

  private fun discovered(device: BluetoothDevice) {
    if (!running || links.containsKey(device.address)) return
    val link = Link(device)
    links[device.address] = link
    try {
      link.gatt = device.connectGatt(context, false, gattCallback, BluetoothDevice.TRANSPORT_LE)
    } catch (_: SecurityException) {
      links.remove(device.address)
    }
  }

  private fun lost(address: String) {
    val link = links.remove(address) ?: return
    failAll(link, "disconnected")
    try {
      link.gatt?.close()
    } catch (_: SecurityException) {
    }
    link.peerId?.let { sendEvent("onPeerLost", mapOf("id" to it)) }
  }

  private val gattCallback = object : BluetoothGattCallback() {
    override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
      val address = gatt.device.address
      main.post {
        if (newState == BluetoothProfile.STATE_CONNECTED && status == BluetoothGatt.GATT_SUCCESS) {
          try {
            if (!gatt.requestMtu(517)) gatt.discoverServices()
          } catch (_: SecurityException) {
          }
        } else {
          lost(address)
        }
      }
    }

    override fun onMtuChanged(gatt: BluetoothGatt, mtu: Int, status: Int) {
      main.post {
        links[gatt.device.address]?.let { if (status == BluetoothGatt.GATT_SUCCESS) it.mtu = mtu }
        try {
          gatt.discoverServices()
        } catch (_: SecurityException) {
        }
      }
    }

    override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) {
      main.post {
        val link = links[gatt.device.address] ?: return@post
        val service = gatt.getService(SERVICE)
        if (service == null) {
          lost(gatt.device.address)
          return@post
        }
        link.inbox = service.getCharacteristic(INBOX)
        val idChar = service.getCharacteristic(ID)
        try {
          if (idChar == null || !gatt.readCharacteristic(idChar)) lost(gatt.device.address)
        } catch (_: SecurityException) {
        }
      }
    }

    @Deprecated("Needed below Android 13")
    override fun onCharacteristicRead(gatt: BluetoothGatt, characteristic: BluetoothGattCharacteristic, status: Int) {
      @Suppress("DEPRECATION")
      val value = characteristic.value ?: ByteArray(0)
      idRead(gatt, characteristic.uuid, value, status)
    }

    override fun onCharacteristicRead(
      gatt: BluetoothGatt,
      characteristic: BluetoothGattCharacteristic,
      value: ByteArray,
      status: Int,
    ) {
      idRead(gatt, characteristic.uuid, value, status)
    }

    override fun onCharacteristicWrite(gatt: BluetoothGatt, characteristic: BluetoothGattCharacteristic, status: Int) {
      main.post {
        val link = links[gatt.device.address] ?: return@post
        link.writing = false
        if (status != BluetoothGatt.GATT_SUCCESS) {
          link.queue.removeFirstOrNull()?.promise?.reject("E_WRITE", "GATT status $status", null)
        }
        pump(link)
      }
    }
  }

  private fun idRead(gatt: BluetoothGatt, uuid: UUID, value: ByteArray, status: Int) {
    if (uuid != ID) return
    val id = String(value, Charsets.UTF_8)
    main.post {
      val link = links[gatt.device.address] ?: return@post
      if (status != BluetoothGatt.GATT_SUCCESS || id.isEmpty() || id == myId) {
        lost(gatt.device.address)
        return@post
      }
      link.peerId = id
      sendEvent("onPeer", mapOf("id" to id, "maxWrite" to link.maxWrite))
    }
  }

  @Suppress("DEPRECATION")
  private fun pump(link: Link) {
    if (link.writing) return
    val gatt = link.gatt ?: return
    val inbox = link.inbox ?: return
    val job = link.queue.firstOrNull() ?: return
    val next = job.chunks.removeFirstOrNull()
    if (next == null) {
      link.queue.removeFirst()
      job.promise.resolve(null)
      pump(link)
      return
    }
    link.writing = true
    val ok = try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        gatt.writeCharacteristic(inbox, next, BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT) == BluetoothGatt.GATT_SUCCESS
      } else {
        inbox.writeType = BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
        inbox.value = next
        gatt.writeCharacteristic(inbox)
      }
    } catch (_: SecurityException) {
      false
    }
    if (!ok) {
      link.writing = false
      link.queue.removeFirst()
      job.promise.reject("E_WRITE", "write refused", null)
      pump(link)
    }
  }

  private fun failAll(link: Link, reason: String) {
    for (job in link.queue) job.promise.reject("E_LINK", reason, null)
    link.queue.clear()
    link.writing = false
  }
}
