import ExpoModulesCore

public class LightMeterModule: Module {
  public func definition() -> ModuleDefinition {
    Name("LightMeter")

    View(LightMeterView.self) {
      Events("onLevel")
      Prop("active") { (view: LightMeterView, active: Bool) in
        view.setActive(active)
      }
    }
  }
}
