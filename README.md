# Story Upload Tool for Instagram

Upload an MP4 to your Instagram Story from a Chromium browser. Story Upload Tool for Instagram previews the clip locally and sends the original file without adding a watermark or re-encoding the video. Instagram may compress it after upload.

## Install

1. Download or clone this repository.
2. Open your browser's extension manager. In Chrome, enter `chrome://extensions` in the address bar.
3. Enable **Developer mode**, click **Load unpacked**, and select the folder containing `manifest.json`.

## Share a story

1. Sign in to [Instagram](https://www.instagram.com/) and verify the active account.
2. Open **Story Upload Tool for Instagram** from the browser's Extensions menu.
3. Select a playable MP4 up to 60 seconds and review the local preview.
4. Click **Share to your story** and keep the tab open until Instagram responds.

The post uses your account's usual Story audience. If Instagram does not confirm publication, check your story before trying again.

## How it works

Story Upload Tool for Instagram runs when you click its toolbar button. It uses your existing Instagram session and sends the MP4 and a first-frame JPEG cover directly to Instagram when you click Share. It does not store login details or send analytics.

Story Upload Tool for Instagram uses Instagram's unofficial upload interface. Instagram can change or restrict that interface.
