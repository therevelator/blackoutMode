package expo.modules.lightmeter

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class LightMeterModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LightMeter")

    View(LightMeterView::class) {
      Events("onLevel")
      Prop("active") { view: LightMeterView, active: Boolean -> view.setActive(active) }
    }
  }
}
