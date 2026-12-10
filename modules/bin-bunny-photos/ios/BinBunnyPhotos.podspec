Pod::Spec.new do |s|
  s.name           = 'BinBunnyPhotos'
  s.version        = '0.1.0'
  s.summary        = 'Photo library, recognition, index and trash for Bin Bunny'
  s.description    = 'Lists the photo library, runs Apple Vision on the phone, keeps a local SQLite index of signals and packs, and moves photos to Recently Deleted.'
  s.author         = ''
  s.homepage       = 'https://github.com/mamarilchristopher/binbunny'
  s.platforms      = {
    :ios => '18.0'
  }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version  = '5.9'

  s.dependency 'ExpoModulesCore'

  s.frameworks = 'Photos', 'Vision', 'UIKit', 'CoreGraphics'
  s.libraries = 'sqlite3'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
