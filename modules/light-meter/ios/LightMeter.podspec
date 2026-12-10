require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'LightMeter'
  s.version        = package['version']
  s.summary        = 'Camera light meter for reading Morse code'
  s.description    = 'Local module of the BlackoutMode app'
  s.license        = 'MIT'
  s.author         = 'BlackoutMode'
  s.homepage       = 'https://github.com/therevelator/blackoutMode'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/therevelator/blackoutMode.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'AVFoundation'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
