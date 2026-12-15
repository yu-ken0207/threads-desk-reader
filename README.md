# Desk Reader for Threads

Looks like you're answering email. You're on Threads.

Turn the Threads website into a mail app: read, like and reply, all from an inbox. A free Chrome extension.

**English** | [繁體中文](README.zh-TW.md)

### Install in 3 steps (Chrome or Edge on a computer, free)

1. Download **[threads-desk-reader.zip](https://github.com/yu-ken0207/threads-desk-reader/releases/latest/download/threads-desk-reader.zip)**, unzip it and keep the folder somewhere you won't delete it (Documents, for example).
2. Type `chrome://extensions` in the address bar, turn on **Developer mode** at the top right, click **Load unpacked** and pick that folder. In Edge, type `edge://extensions`; **Developer mode** is at the bottom left.
3. Open [threads.com](https://www.threads.com/). See an inbox? You're done.

Stuck? The [install guide with pictures](#install-step-by-step) goes through it slowly. No coding, and no GitHub account needed.

📱 Reading this on your phone? It installs on a computer only: send yourself this link and open it there.

![Scrolling a social feed on a laptop; one click on the toolbar button and the posts shrink into a mail list; a colleague walks past the desk and the screen just looks like work](docs/en/ad.gif)

([Full 30-second video with sound, MP4](https://github.com/yu-ken0207/threads-desk-reader/releases/download/v0.7.3/desk-reader-video-30s-en.mp4): it goes on to replying, playing a video and a narrower window. [15-second vertical video, MP4](https://github.com/yu-ken0207/threads-desk-reader/releases/download/v0.7.3/desk-reader-video-15s-vertical-en.mp4). The site, accounts, posts, coffee, cats and colleague in the video are made up.)

- [What it is](#what-it-is)
- [Features](#features)
- [Install, step by step](#install-step-by-step)
- [How to use it](#how-to-use-it)
- [Update, turn off, remove](#update-turn-off-remove)
- [FAQ](#faq)
- [Privacy](#privacy) · [Disclaimer](#disclaimer) · [License](#license)

## What it is

The scariest part of scrolling Threads at work isn't running out of posts. It's footsteps behind you.

Desk Reader is a Chrome extension. Once it's installed, the Threads website (threads.com) turns into a mail app so serious it's almost boring:

- Every post is a "mail". Click it to read the whole thing and its replies.
- Food pics, cat pics and travel videos are filed away as "attachments" that open only when you click.
- The browser tab says "Inbox" and wears an envelope icon. Even the tab is working hard.
- A like is a "flag" and a reply is, well, a reply. It all looks like business.

Threads still runs underneath. Desk Reader just puts it in a suit, scrolls the page and presses Threads' own buttons for you.

### When it comes in handy

- The five minutes before a meeting, when everyone is "checking email". So are you.
- Lunch at your desk, with your manager at the next table.
- Waiting for a build, a download or a report to finish.
- In the library, when the person next to you keeps glancing at your screen.

## Features

![Desk Reader demo: opening mail, viewing a photo, liking, replying, playing a video, switching to dark mode and to the web mail layout](docs/en/demo.gif)

([Download the full-quality demo video, MP4](docs/en/demo.mp4))

| | |
|---|---|
| ![Inbox](docs/en/overview.png) | **Inbox**<br>Today's hot takes, yesterday's drama and Wednesday's deep thoughts, all listed as mail, newest first. Four folders on the left: Inbox (For you), Following, Notifications and Sent (your own posts). Scroll to the end to load more. |
| ![Photo attachment](docs/en/photo.png) | **Photo attachments**<br>Mail with photos gets a paperclip. Photos are named like image1.jpg, which sounds just like a chart in a report. Click to open one in place, click again to put it away. Faster than switching windows. |
| ![Video attachment](docs/en/video.png) | **Video attachments**<br>Videos are named video1.mp4 and play in a small window, muted to start (this matters). ✕ or Esc closes it instantly. One attachment at a time. |
| ![Reply](docs/en/reply.png) | **Reply and like**<br>Reply at the top right answers the post; the small arrow beside each reply answers that reply. Typing looks exactly like answering email, so nobody will wonder. The flag is a like: click again to take it back. |
| ![Boss key](docs/en/boss.png) | **Boss key**<br>Someone coming? Press <kbd>`</kbd>, the key under Esc, and the screen turns into a meeting notice from the Admin Office. Videos stop too. Press it again once they are gone and you are back where you were, half-written reply included. |
| ![Dark mode](docs/en/dark.png) | **Dark mode**<br>Easy on the eyes when you're working late. Follows your computer's setting. The settings button at the top right picks system, light or dark. |
| ![Web mail layout](docs/en/web.png) | **Web mail layout**<br>Your office uses web mail? Switch the layout to "Web mail" with the settings button: one line per mail, and a mail opens full page, just like the screens around you. |

Also: show only unread mail, move through the list with ↑ ↓ (or j, k), and the unread count in the tab title. In the list, senders read like names (`coffee.lab` becomes Coffee Lab), the subject is just the first sentence, and emoji are left out, so from across the room every row looks like work mail.

## Install, step by step

It takes about 3 minutes, less than making a coffee, and needs no technical knowledge. You need **Chrome on a computer** (Edge, Brave and other Chromium browsers work too) and a Threads account.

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

> Later, Chrome may sometimes pop up "Disable developer mode extensions". That's normal: close it with ✕, don't click Disable. See the [FAQ](#faq).

### Step 7: Pin the button (recommended)

Click the puzzle-piece icon at Chrome's top right, find Desk Reader and click the pin beside it. A blue envelope button now sits in the toolbar: one click turns the mail view off and on.

### Step 8: Start reading

Open https://www.threads.com/ and sign in (if it's already open, press F5 to reload). See the inbox? Congratulations: from now on you look extremely busy.

## How to use it

**Reading**
- Pick a folder on the left, click a mail in the list, and the post shows on the right. Replies load underneath by themselves.
- Bold blue mail is unread. The **Unread** tab at the top shows only those.
- Scroll to the bottom of the list to load more posts.
- ↑ ↓ (or j, k) move to the previous or next mail.

**Boss key**
- Press <kbd>`</kbd> (under Esc, left of 1) and the screen shows a few fake work mails. Press it again to come back.
- Open photos and videos close with it, and videos stop playing.
- While you are typing a reply, the key types a character instead. Click outside the reply box first.

**Photos and videos**
- A paperclip means the mail has attachments. Click `image1.jpg` to open a photo, `video1.mp4` to play a video.
- One attachment is open at a time: opening another closes the first. Close a video with ✕ or Esc. Videos start muted; turn the sound on in the video itself.

**Liking**
- Click the flag at the top right of the reading pane. A red flag means you liked the post; click again to take it back.

**Replying**
- To the post: click the Reply arrow at the top right.
- To a reply: click the small arrow on the right of that reply.
- Type in the box that opens and click **Send** to post it from your account, or **Discard** to drop it.

**Layout and colors**
- Click the settings button (the sun/moon icon) at the top right.
- Under Layout, pick Desktop mail app or Web mail; under Colors, pick System, Light or Dark.
- In the web mail layout a mail opens full page; click ← at the top left or press Esc to go back to the list.

**Back to plain Threads for a moment**
- Click the blue envelope button in the toolbar. The mail view goes away and the button shows "OFF". Click again to bring it back: the posts on screen shrink, one by one, into mail. With reduced motion turned on in your computer's settings, it switches without the animation.

## Update, turn off, remove

- **Update**: download and unzip the new version as in steps 1 and 2, replace the old `threads-desk-reader` folder with it (same place), click ↻ (Reload) on the Desk Reader card in `chrome://extensions`, then reload Threads.
- **Turn off for now**: click the envelope button in the toolbar, or switch Desk Reader off in `chrome://extensions`.
- **Remove**: click **Remove** on the Desk Reader card in `chrome://extensions`. You can then delete the folder.

## FAQ

**Chrome says "Disable developer mode extensions". Is it a virus?**
No. Chrome shows this reminder now and then for every extension you load by hand. Close it with the ✕ at the top right. If you clicked Disable by mistake, Desk Reader is switched off: turn its switch back on in `chrome://extensions`.

**Threads doesn't turn into an inbox.**
1. Reload Threads with F5.
2. In `chrome://extensions`, check that Desk Reader's switch is on.
3. If the envelope button in the toolbar shows "OFF", click it.
4. The address must be `www.threads.com`. The phone app and other sites don't change.

**Are likes and replies real?**
Yes. The flag really likes the post and Send really replies from your account, where everyone can see it. It looks like email, but it doesn't go out like email, so think before you send. Desk Reader never does anything you didn't click.

**So my company can't tell I'm on Threads?**
It only fools the person standing behind you. Your company's network can still see that you're visiting threads.com: Desk Reader changes the look, not the connection. How you use it at work is up to you.

**Why do some posts say I can't reply?**
When the author's settings don't allow your reply (for example, a private profile can only reply to its followers), Threads offers no reply box, so Desk Reader tells you instead of typing anything.

**It says it's not sure my reply was sent.**
Check the original Threads page to see whether the reply is there before sending it again. Desk Reader never resends by itself, so you won't reply twice by accident.

**With a video post open, reloading shows only that post.**
While a post with a video is selected, the page stays on that post (that's where its video plays). Pick another mail to go back to the inbox.

**Something suddenly stopped working.**
Desk Reader reads the Threads web page as it is drawn today, so a Threads update can break parts of it for a while. Please report it in [Issues](https://github.com/yu-ken0207/threads-desk-reader/issues) or wait for a new version.

**Does it work on my phone?**
No. Only Chrome (and other Chromium browsers) on a computer. Phones are easy enough to hide already.

## Privacy

- Desk Reader reads only what Threads has already put on your screen.
- It connects to no website of its own and collects or sends nothing. What you read stays between you (and Threads).
- It stores three settings in your Chrome: whether the mail view is on, the layout and the colors.
- Permissions: `storage` for those three settings, and `https://www.threads.com/*` to draw the mail view on Threads.
- The full [privacy policy](PRIVACY.md) has the details.

## Disclaimer

Desk Reader is an independent personal project. It is not affiliated with, endorsed by or connected to Meta or Threads. Threads is a trademark of Meta Platforms, Inc. The layout follows common desktop mail apps; all icons are its own and no product's name or logo is used. You are responsible for using it within the Threads terms of use.

## Development

Plain JavaScript modules, no build step. Tests use Vitest and jsdom:

```
npm install
npm test
```

`npm run pack` builds the zips from the last commit into `dist/`: `threads-desk-reader.zip` for Releases and `desk-reader-store-<version>.zip` for the Chrome and Edge stores.

The demo video and screenshots in this README are made by the scripts in [tools/showcase](tools/showcase/README.md), so they can be redone when the look changes.

## License

[MIT](LICENSE)
