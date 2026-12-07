HAPPY WHEELS -> ANDROID APK
===========================

What this is
  An Android app (a full-screen WebView) that runs your copy of the game, including the
  character-menu patch, with on-screen touch controls. The game's own files are packed into
  the APK. Levels still load from the internet like in the desktop game, so the phone needs
  a connection for the level browser.

KEEP THIS FOLDER INSIDE the Happy Wheels folder (next to "resources"). The build copies the
game files from ..\resources\webroot, so any change you make to the game (like the menu)
goes into the next APK.

OPTION A - Build on your PC (Android Studio)
  1. Install Android Studio (it brings the Android SDK and JDK).
  2. File > Open > pick this "APK Builder" folder, let it sync.
  3. Double-click prepare-assets.bat once (copies the game in).
  4. Build > Build APK(s). The APK ends up in app\build\outputs\apk\debug\app-debug.apk
  (Or, if you have Gradle on PATH: just double-click build-apk.bat -> HappyWheels-debug.apk.)

OPTION B - Build on GitHub, no setup (free)
  1. Double-click prepare-assets.bat.
  2. Make a PRIVATE repo (the game files are not yours to share) and upload everything in
     this folder. In the repo, create the path .github/workflows/ and put build-apk.yml
     in it (on GitHub: Add file > Create new file, type ".github/workflows/build-apk.yml"
     as the name, paste the contents of build-apk.yml).
  3. Actions tab > "Build Happy Wheels APK" > Run workflow.
  4. Download the artifact "HappyWheels-debug-apk" -> unzip -> app-debug.apk.

INSTALLING ON A PHONE
  Copy the APK over, open it, allow "install unknown apps" when asked. It is a debug build
  (signed with a debug key), fine for personal use.

CONTROLS (on-screen)
  Bottom-left: arrows. Bottom-right: SPACE, SHIFT, CTRL, Z. ESC and Enter above them.
  The small PAD button (top-right) hides/shows the controls. The Android Back button = Esc.
  The red "Char:" button (top-left) is your any-character-on-any-map menu.

KNOWN ISSUES (this build has NOT been tested on a real device)
  - Steam things (achievements, Steam login, friends) do nothing on Android.
  - Logging in to your totaljerkface.com account from the app is not supported yet.
  - The level editor needs a mouse and is awkward on touch.
  - Performance depends on the phone; the game was made for desktop.
  - If the app opens to a black screen, the game files were not copied: run prepare-assets.bat.
