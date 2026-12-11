# Desk Reader: Threads as an office inbox

Turn the Threads website into a mail app: read, like and reply, all from an inbox. A free Chrome extension.

**English** | [繁體中文](README.zh-TW.md)

![Desk Reader demo: opening mail, viewing a photo, liking, replying, playing a video, switching to dark mode](docs/en/demo.gif)

([Download the full-quality demo video, MP4](docs/en/demo.mp4). All accounts, posts and photos in the demo are made up.)

- [What it is](#what-it-is)
- [Features](#features)
- [Install, step by step](#install-step-by-step)
- [How to use it](#how-to-use-it)
- [Update, turn off, remove](#update-turn-off-remove)
- [FAQ](#faq)
- [Privacy](#privacy) · [Disclaimer](#disclaimer) · [License](#license)

## What it is

Desk Reader is a Chrome extension. Once it is installed, the Threads website (threads.com) looks like a desktop mail app:

- Every post becomes a "mail". Click it to read the whole post and its replies.
- Photos and videos become "attachments" that open only when you click them.
- The browser tab says "Inbox" and shows an envelope icon.
- You can like posts (with a flag) and reply.

It is for anyone who wants to read Threads quietly at the office, in class or in a café. Threads still runs underneath: Desk Reader only changes the look, scrolls the page and presses Threads' own buttons for you.

## Features

| | |
|---|---|
| ![Inbox](docs/en/overview.png) | **Inbox**<br>Posts are listed as mail, newest first, grouped under Today, Yesterday and the weekday. Four folders on the left: Inbox (For you), Following, Notifications and Sent (your own posts). Scroll to the end to load more. |
| ![Photo attachment](docs/en/photo.png) | **Photo attachments**<br>Mail with photos shows a paperclip. Photos are listed as attachments like image1.jpg: click to open one in place, click again to close it. |
| ![Video attachment](docs/en/video.png) | **Video attachments**<br>Videos are listed as video1.mp4 and play in a small window. Close it with ✕ or Esc. One attachment is open at a time. |
| ![Reply](docs/en/reply.png) | **Reply and like**<br>Reply at the top right answers the post; the small arrow beside each reply answers that reply. The flag is a like: click again to take it back. |
| ![Dark mode](docs/en/dark.png) | **Dark mode**<br>Follows your computer's setting. The button at the top right switches between system, light and dark. |

Also: show only unread mail, move through the list with ↑ ↓ (or j, k), and the unread count in the tab title.

## Install, step by step

It takes about 3 minutes and needs no technical knowledge. You need **Chrome on a computer** (Edge, Brave and other Chromium browsers work too) and a Threads account.

> Desk Reader isn't in the Chrome Web Store yet, so it is installed with Chrome's built-in "Load unpacked" option, shown below.

### Step 1: Download

Click to download: **[threads-desk-reader.zip](https://github.com/yu-ken0207/threads-desk-reader/releases/latest/download/threads-desk-reader.zip)**

It usually goes to your Downloads folder.

### Step 2: Unzip

- **Windows**: right-click `threads-desk-reader.zip`, choose **Extract All…**, then **Extract**.
- **Mac**: double-click `threads-desk-reader.zip`.

You now have a folder called `threads-desk-reader`. **Keep this folder: don't delete or move it later**, because Chrome loads Desk Reader from it every time. Put it somewhere you won't tidy away (Documents, for example) before the next step.

### Step 3: Open Chrome's extensions page

Type this into Chrome's address bar and press Enter:

```
chrome://extensions
```

(Or use the ⋮ menu at the top right → Extensions → Manage Extensions.)

### Step 4: Turn on Developer mode

Switch on **Developer mode** at the top right (1 in the picture).

![Turn on Developer mode](docs/en/install-devmode.png)

### Step 5: Load Desk Reader

New buttons appear at the top left. Click **Load unpacked** (2), choose the `threads-desk-reader` folder from step 2, and click **Select Folder**.

![Click Load unpacked](docs/en/install-load.png)

> Pick the folder that has `manifest.json` directly inside it. If you open the folder and see another folder with the same name, go one level deeper and pick that one.

### Step 6: Check it's there

Desk Reader appears with a blue envelope icon, and its switch at the bottom right is blue (on). That's it (3).

![Installed](docs/en/install-done.png)

### Step 7: Pin the button (recommended)

Click the puzzle-piece icon at Chrome's top right, find Desk Reader and click the pin beside it. A blue envelope button now sits in the toolbar: one click turns the mail view off and on.

### Step 8: Start reading

Open https://www.threads.com/ and sign in (if it's already open, press F5 to reload). When you see the inbox, you're done!

## How to use it

**Reading**
- Pick a folder on the left, click a mail in the list, and the post shows on the right. Replies load underneath by themselves.
- Bold blue mail is unread. The **Unread** tab at the top shows only those.
- Scroll to the bottom of the list to load more posts.
- ↑ ↓ (or j, k) move to the previous or next mail.

**Photos and videos**
- A paperclip means the mail has attachments. Click `image1.jpg` to open a photo, `video1.mp4` to play a video.
- One attachment is open at a time: opening another closes the first. Close a video with ✕ or Esc. Videos start muted; turn the sound on in the video itself.

**Liking**
- Click the flag at the top right of the reading pane. A red flag means you liked the post; click again to take it back.

**Replying**
- To the post: click the Reply arrow at the top right.
- To a reply: click the small arrow on the right of that reply.
- Type in the box that opens and click **Send** to post it from your account, or **Discard** to drop it.

**Dark mode**
- Click the sun/moon button at the top right to switch between system, light and dark.

**Back to plain Threads for a moment**
- Click the blue envelope button in the toolbar. The mail view goes away and the button shows "OFF". Click again to bring it back.

## Update, turn off, remove

- **Update**: download and unzip the new version as in steps 1 and 2, replace the old `threads-desk-reader` folder with it (same place), click ↻ (Reload) on the Desk Reader card in `chrome://extensions`, then reload Threads.
- **Turn off for now**: click the envelope button in the toolbar, or switch Desk Reader off in `chrome://extensions`.
- **Remove**: click **Remove** on the Desk Reader card in `chrome://extensions`. You can then delete the folder.

## FAQ

**Threads doesn't turn into an inbox.**
1. Reload Threads with F5.
2. In `chrome://extensions`, check that Desk Reader's switch is on.
3. If the envelope button in the toolbar shows "OFF", click it.
4. The address must be `www.threads.com`. The phone app and other sites don't change.

**Are likes and replies real?**
Yes. The flag really likes the post and Send really replies from your account, where everyone can see it. Desk Reader never does anything you didn't click.

**Why do some posts say I can't reply?**
When the author's settings don't allow your reply (for example, a private profile can only reply to its followers), Threads offers no reply box, so Desk Reader tells you instead of typing anything.

**It says it's not sure my reply was sent.**
Check the original Threads page to see whether the reply is there before sending it again. Desk Reader never resends by itself, so you won't reply twice by accident.

**With a video post open, reloading shows only that post.**
While a post with a video is selected, the page stays on that post (that's where its video plays). Pick another mail to go back to the inbox.

**Something suddenly stopped working.**
Desk Reader reads the Threads web page as it is drawn today, so a Threads update can break parts of it for a while. Please report it in [Issues](https://github.com/yu-ken0207/threads-desk-reader/issues) or wait for a new version.

**Does it work on my phone?**
No. Only Chrome (and other Chromium browsers) on a computer.

## Privacy

- Desk Reader reads only what Threads has already put on your screen.
- It connects to no website of its own and collects or sends nothing.
- It stores two settings in your Chrome: whether the mail view is on, and the theme.
- Permissions: `storage` for those two settings, and `https://www.threads.com/*` to draw the mail view on Threads.

## Disclaimer

Desk Reader is an independent personal project. It is not affiliated with, endorsed by or connected to Meta or Threads. Threads is a trademark of Meta Platforms, Inc. The layout follows common desktop mail apps; all icons are its own and no product's name or logo is used. You are responsible for using it within the Threads terms of use.

## Development

Plain JavaScript modules, no build step. Tests use Vitest and jsdom:

```
npm install
npm test
```

The demo video and screenshots in this README are made by the scripts in [tools/showcase](tools/showcase/README.md), so they can be redone when the look changes.

## License

[MIT](LICENSE)
