# Store listing

Text and answers for the Chrome Web Store and Microsoft Edge Add-ons forms, kept here so every
submission says the same thing. Chinese (Traditional) is the main listing; English is the second.

## Package

Upload `dist/desk-reader-store-<version>.zip` from `npm run pack`: manifest.json sits at the top of
that zip, as both stores require. The Releases zip keeps everything in one folder for people who
install by hand.

## Name and summary

| Field | Chinese (Traditional) | English |
|---|---|---|
| Name (from `_locales`, max 75) | Desk Reader for Threads | Desk Reader for Threads |
| Summary (from `_locales`, max 132) | 把 Threads 網頁版換成辦公郵件軟體的外觀，可以看、按讚和回覆。非官方工具，與 Meta 無關。 | Shows Threads on the web as an office mail app: read, like and reply. Unofficial, not affiliated with Meta. |

The name says "for Threads" so the listing can be found by searching for Threads, and it never
reads as Meta's own product. The icon is an envelope, not the Threads logo.

## Description

### Chinese (Traditional)

```
表面上在回信，其實在滑 Threads。

Desk Reader 把 Threads 網頁版換成辦公郵件軟體的樣子：貼文變成郵件，照片和影片變成附件，按讚是插旗標，回覆就是回信。遠遠看過去，你只是在處理信件。

功能
• 收件匣、追蹤中、通知、寄件備份四個資料夾，照時間排成郵件清單
• 照片、影片收成附件（image1.jpg、video1.mp4），點了才打開
• 按工具列按鈕開啟時，畫面上的貼文會縮成一封封郵件，排進收件匣
• 視窗拉窄也能用：放不下時左邊的資料夾欄會收起來
• 直接在閱讀窗格按讚、回覆貼文或留言
• 老闆鍵：按 Esc 下面的 ` 鍵，畫面馬上換成幾封無聊的公事信，影片也會停止；再按一次回到剛剛的地方
• 清單裡的寄件者像人名、主旨只取第一句、不顯示表情符號
• 兩種版面：郵件軟體或網頁信箱，挑跟你公司一樣的那種
• 深色模式、只看未讀、鍵盤 ↑ ↓（或 j、k）換信
• 分頁標題顯示「收件匣」和信封圖示
• 繁體中文和英文介面

隱私
• 不收集、不傳送任何資料，沒有伺服器、沒有廣告
• 只讀 Threads 已經顯示在你畫面上的內容
• 只存三個設定在你的電腦上：開或關、版面、顏色
• 原始碼公開：https://github.com/yu-ken0207/threads-desk-reader

注意
• 只換外觀，騙得過站在你背後的人，騙不過公司的網路設備。請遵守公司規定和 Threads 的使用條款。
• 按工具列上的按鈕可以隨時切回原本的 Threads。

Desk Reader 是個人的獨立專案，跟 Meta、Threads 沒有任何關係，也沒有得到它們的認可。Threads 是 Meta Platforms, Inc. 的商標。
```

### English

```
Looks like you're answering email. You're on Threads.

Desk Reader shows the Threads website as an office mail app: posts become mail, photos and videos become attachments, a like is a flag and a reply is, well, a reply. From across the room, you're just going through your inbox.

Features
• Inbox, Following, Notifications and Sent folders, sorted by time like mail
• Photos and videos as attachments (image1.jpg, video1.mp4) that open only when you click them
• Turn it on from the toolbar and the posts on screen shrink into mail and file into the inbox
• Works in a narrow window: the folder bar folds away when there is no room
• Like posts and reply to posts or replies right from the reading pane
• Boss key: press ` (the key under Esc) and the screen turns into a few dull work mails, videos stop; press it again to come back where you were
• In the list, senders read like names, the subject is the first sentence, and emoji are left out
• Two layouts, desktop mail app or web mail: pick the one your office uses
• Dark mode, unread filter, ↑ ↓ (or j, k) to move between mails
• The tab says "Inbox" and shows an envelope
• English and Traditional Chinese

Privacy
• Collects and sends nothing; no server, no ads
• Reads only what Threads has already shown on your screen
• Stores three settings on your device: on or off, the layout and the colors
• Open source: https://github.com/yu-ken0207/threads-desk-reader

Good to know
• It changes the look only. It fools the person behind you, not your company's network. Follow your workplace's rules and the Threads terms of use.
• The toolbar button switches back to the normal Threads page at any time.

Desk Reader is an independent project. It is not affiliated with, endorsed by or connected to Meta or Threads. Threads is a trademark of Meta Platforms, Inc.
```

## Category and language

- Category: Social & Communication (Chrome); Social (Edge)
- Languages: Chinese (Traditional), English

## Privacy practices (Chrome Web Store "Privacy" tab)

**Single purpose**

> Shows the Threads website (threads.com) as an email inbox, so the user can read, like and reply to posts in a mail-style layout.

**Permission justification**

| Permission | Justification |
|---|---|
| `storage` | Saves three settings on the user's device: whether the mail view is on, the layout (desktop mail app or web mail) and the colors (system, light or dark). Nothing else is stored. |
| Host permission `https://www.threads.com/*` | The content script runs only on threads.com. It reads the posts Threads has already shown on the page and draws the mail view over it. Likes and replies are done by pressing Threads' own buttons on that page. |

**Remote code**: No. All code is in the package; nothing is downloaded or evaluated at run time.

**Data usage**: Does not collect any of the listed data types. Page content is read only inside the
browser to draw the mail view and never leaves the device. Certify all three statements (not sold or
transferred to third parties, not used for purposes unrelated to the single purpose, not used for
creditworthiness or lending).

**Privacy policy URL**: https://github.com/yu-ken0207/threads-desk-reader/blob/main/PRIVACY.md

## Edge Add-ons

- Publisher display name: yu-ken0207. No registration fee; a Microsoft account is enough.
- Same name, summary, description, category and privacy policy URL as above. The summary comes
  from the manifest; the description must be 250 to 10,000 characters (both are within that).
- Availability: Public, all markets.
- Properties: category Social; website https://github.com/yu-ken0207/threads-desk-reader; support
  contact https://github.com/yu-ken0207/threads-desk-reader/issues; mature content off.
- Privacy page: same answers as the Chrome "Privacy" tab above (single purpose, permissions, no
  remote code, no data collected, privacy policy URL).
- Store listing images, per language: logo `docs/store/logo-300.png`, the five screenshots (Edge
  takes up to 6, at 1280 × 800), and `promo-small.png` as the small promotional tile.
- Search terms (max 7 terms, 21 words, 30 characters each):
  - Chinese: Threads、郵件、收件匣、上班、偽裝、閱讀器、脆
  - English: Threads, email, inbox, office, work, reader, disguise
- "Does your extension access, collect or transmit personal information?" No: it reads page content
  only inside the browser and transmits nothing.
- Notes for certification: "Works on threads.com only. A test account is not required to see the mail
  view: the home feed works signed out. Liking and replying need a signed-in Threads account."

## Images

Made by `npm run media:store -- zh` and `-- en` from the demo page in `tools/showcase`, which uses
made-up posts only, never real Threads users. The demo clock is set to 4:30 PM so the times look like
a working day.

| Asset | Size | File |
|---|---|---|
| Store icon | 128 × 128 | `icons/icon128.png` |
| Screenshots | 1280 × 800 | `docs/store/<lang>/1-inbox.png`, `2-boss-key.png`, `3-reply.png`, `4-attachment.png`, `5-web-mail.png` |
| Small promo tile (Chrome) | 440 × 280 | `docs/store/<lang>/promo-small.png` |
| Store logo (Edge) | 300 × 300 | `docs/store/logo-300.png` |
| Marquee promo tile (Chrome, optional) | 1400 × 560 | Not made |

Upload the `zh` set for the Chinese (Traditional) listing and the `en` set for English.
