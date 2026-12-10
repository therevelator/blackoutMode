import CoreBluetooth
import ExpoModulesCore

let serviceUUID = CBUUID(string: "7B1E0001-6C3A-4D2F-9B8E-B1AC0A7E0001")
let inboxUUID = CBUUID(string: "7B1E0002-6C3A-4D2F-9B8E-B1AC0A7E0001")
let idUUID = CBUUID(string: "7B1E0003-6C3A-4D2F-9B8E-B1AC0A7E0001")

struct PeerRecord: Record {
  @Field var id: String = ""
  @Field var maxWrite: Int = 0
}

/// One outgoing batch of chunks for a peer, written one by one with response.
final class SendJob {
  var chunks: [Data]
  let promise: Promise
  init(chunks: [Data], promise: Promise) {
    self.chunks = chunks
    self.promise = promise
  }
}

/// A phone we connected to as central.
final class Link {
  let peripheral: CBPeripheral
  var inbox: CBCharacteristic?
  var peerId: String?
  var queue: [SendJob] = []
  var writing = false
  init(_ p: CBPeripheral) { peripheral = p }
}

public class BleMessagingModule: Module {
  private let q = DispatchQueue(label: "blackoutmode.ble")
  private var central: CBCentralManager?
  private var peripheralManager: CBPeripheralManager?
  private var delegate: BleDelegate?
  private var myId: String = ""
  private var links: [UUID: Link] = [:]

  public func definition() -> ModuleDefinition {
    Name("BleMessaging")

    Events("onPeer", "onPeerLost", "onChunk", "onState")

    Function("start") { (id: String) in
      self.q.async { self.start(id) }
    }

    Function("stop") {
      self.q.async { self.stop() }
    }

    Function("state") { () -> String in
      self.q.sync { self.stateName() }
    }

    Function("peers") { () -> [PeerRecord] in
      self.q.sync {
        self.links.values.compactMap { l -> PeerRecord? in
          guard let id = l.peerId, l.inbox != nil else { return nil }
          var r = PeerRecord()
          r.id = id
          r.maxWrite = l.peripheral.maximumWriteValueLength(for: .withResponse)
          return r
        }
      }
    }

    AsyncFunction("send") { (peerId: String, chunks: [String], promise: Promise) in
      self.q.async {
        guard let link = self.links.values.first(where: { $0.peerId == peerId && $0.inbox != nil }) else {
          promise.reject("E_NO_PEER", "Peer not in range")
          return
        }
        let data = chunks.compactMap { Data(base64Encoded: $0) }
        link.queue.append(SendJob(chunks: data, promise: promise))
        self.pump(link)
      }
    }

    OnDestroy {
      self.q.sync { self.stop() }
    }
  }

  // MARK: lifecycle (all on q)

  private func start(_ id: String) {
    myId = id
    if central == nil {
      let d = BleDelegate(self)
      delegate = d
      central = CBCentralManager(delegate: d, queue: q)
      peripheralManager = CBPeripheralManager(delegate: d, queue: q)
    } else {
      centralReady()
      peripheralReady()
    }
  }

  private func stop() {
    central?.stopScan()
    for l in links.values {
      failAll(l, "stopped")
      central?.cancelPeripheralConnection(l.peripheral)
    }
    links.removeAll()
    peripheralManager?.stopAdvertising()
    peripheralManager?.removeAllServices()
    central = nil
    peripheralManager = nil
    delegate = nil
  }

  fileprivate func stateName() -> String {
    switch central?.state {
    case .poweredOn: return "on"
    case .poweredOff: return "off"
    case .unauthorized: return "unauthorized"
    case .unsupported: return "unsupported"
    case .none: return "idle"
    default: return "unknown"
    }
  }

  fileprivate func centralReady() {
    sendEvent("onState", ["state": stateName()])
    guard let c = central, c.state == .poweredOn else { return }
    c.scanForPeripherals(withServices: [serviceUUID], options: [CBCentralManagerScanOptionAllowDuplicatesKey: false])
  }

  fileprivate func peripheralReady() {
    guard let pm = peripheralManager, pm.state == .poweredOn, !myId.isEmpty else { return }
    pm.removeAllServices()
    let inbox = CBMutableCharacteristic(type: inboxUUID, properties: [.write], value: nil, permissions: [.writeable])
    let idChar = CBMutableCharacteristic(type: idUUID, properties: [.read], value: myId.data(using: .utf8), permissions: [.readable])
    let service = CBMutableService(type: serviceUUID, primary: true)
    service.characteristics = [inbox, idChar]
    pm.add(service)
    pm.stopAdvertising()
    pm.startAdvertising([CBAdvertisementDataServiceUUIDsKey: [serviceUUID]])
  }

  // MARK: central side

  fileprivate func discovered(_ p: CBPeripheral) {
    guard links[p.identifier] == nil else { return }
    let link = Link(p)
    links[p.identifier] = link
    p.delegate = delegate
    central?.connect(p, options: nil)
  }

  fileprivate func connected(_ p: CBPeripheral) {
    p.discoverServices([serviceUUID])
  }

  fileprivate func lost(_ p: CBPeripheral) {
    guard let link = links.removeValue(forKey: p.identifier) else { return }
    failAll(link, "disconnected")
    if let id = link.peerId { sendEvent("onPeerLost", ["id": id]) }
  }

  fileprivate func servicesFound(_ p: CBPeripheral) {
    guard let s = p.services?.first(where: { $0.uuid == serviceUUID }) else {
      central?.cancelPeripheralConnection(p)
      return
    }
    p.discoverCharacteristics([inboxUUID, idUUID], for: s)
  }

  fileprivate func characteristicsFound(_ p: CBPeripheral, _ s: CBService) {
    guard let link = links[p.identifier] else { return }
    for c in s.characteristics ?? [] {
      if c.uuid == inboxUUID { link.inbox = c }
      if c.uuid == idUUID { p.readValue(for: c) }
    }
  }

  fileprivate func valueRead(_ p: CBPeripheral, _ c: CBCharacteristic) {
    guard c.uuid == idUUID, let link = links[p.identifier], let v = c.value, let id = String(data: v, encoding: .utf8) else { return }
    if id == myId {
      central?.cancelPeripheralConnection(p)
      return
    }
    link.peerId = id
    sendEvent("onPeer", ["id": id, "maxWrite": p.maximumWriteValueLength(for: .withResponse)])
  }

  fileprivate func wrote(_ p: CBPeripheral, _ error: Error?) {
    guard let link = links[p.identifier] else { return }
    link.writing = false
    if let error {
      if let job = link.queue.first {
        link.queue.removeFirst()
        job.promise.reject("E_WRITE", error.localizedDescription)
      }
    }
    pump(link)
  }

  private func pump(_ link: Link) {
    guard !link.writing, let inbox = link.inbox, let job = link.queue.first else { return }
    if job.chunks.isEmpty {
      link.queue.removeFirst()
      job.promise.resolve()
      pump(link)
      return
    }
    let next = job.chunks.removeFirst()
    link.writing = true
    link.peripheral.writeValue(next, for: inbox, type: .withResponse)
  }

  private func failAll(_ link: Link, _ reason: String) {
    for job in link.queue { job.promise.reject("E_LINK", reason) }
    link.queue.removeAll()
    link.writing = false
  }

  // MARK: peripheral side

  fileprivate func received(_ pm: CBPeripheralManager, _ requests: [CBATTRequest]) {
    for r in requests where r.characteristic.uuid == inboxUUID {
      if let v = r.value {
        sendEvent("onChunk", ["link": r.central.identifier.uuidString, "data": v.base64EncodedString()])
      }
    }
    if let first = requests.first { pm.respond(to: first, withResult: .success) }
  }
}

/// CoreBluetooth delegates must be NSObjects; this forwards to the module.
final class BleDelegate: NSObject, CBCentralManagerDelegate, CBPeripheralManagerDelegate, CBPeripheralDelegate {
  weak var m: BleMessagingModule?
  init(_ m: BleMessagingModule) { self.m = m }

  func centralManagerDidUpdateState(_ central: CBCentralManager) { m?.centralReady() }

  func centralManager(_ central: CBCentralManager, didDiscover peripheral: CBPeripheral, advertisementData: [String: Any], rssi RSSI: NSNumber) {
    m?.discovered(peripheral)
  }

  func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) { m?.connected(peripheral) }

  func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) { m?.lost(peripheral) }

  func centralManager(_ central: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: Error?) { m?.lost(peripheral) }

  func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) { m?.servicesFound(peripheral) }

  func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
    m?.characteristicsFound(peripheral, service)
  }

  func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
    m?.valueRead(peripheral, characteristic)
  }

  func peripheral(_ peripheral: CBPeripheral, didWriteValueFor characteristic: CBCharacteristic, error: Error?) {
    m?.wrote(peripheral, error)
  }

  func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) { m?.peripheralReady() }

  func peripheralManager(_ peripheral: CBPeripheralManager, didReceiveWrite requests: [CBATTRequest]) {
    m?.received(peripheral, requests)
  }
}
