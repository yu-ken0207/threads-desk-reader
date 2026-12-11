// Plays a Threads video without leaving the mail view: the video cannot be copied out of
// Threads (blob: stream, no captureStream tracks), so the mail view opens a preview window and cuts a
// hole where Threads draws that video. Clicks in the hole reach Threads' own player.
const VIDEO_WAIT = 15000; // ms for the video to be on the page, project-defined

const hole = r => `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${r.left}px ${r.top}px, ${r.right}px ${r.top}px, ${r.right}px ${r.bottom}px, ${r.left}px ${r.bottom}px, ${r.left}px ${r.top}px)`;

// host: the element holding the whole mail view. frame: the window drawn around the hole (view.js).
export function createVideoViewer({ win, host, frame }) {
  let open = null; // { video, raf } while a video is shown

  function close() {
    if (!open) return;
    win.cancelAnimationFrame(open.raf);
    if (open.video) open.video.pause();
    open = null;
    host.style.clipPath = '';
    frame.hide();
  }

  // find(): the <video> to show, or null while it is not on the page yet.
  async function show(title, find) {
    close();
    const token = { video: null, raf: 0 };
    open = token;
    frame.loading(title);
    const start = Date.now();
    let video = null;
    while (open === token && !(video = find()) && Date.now() - start < VIDEO_WAIT) {
      await new Promise(r => win.setTimeout(r, 150));
    }
    if (open !== token) return;
    if (!video) {
      frame.failed(title);
      return;
    }
    video.scrollIntoView({ block: 'center', inline: 'center' });
    token.video = video;
    // Follow the video while it moves or Threads draws it again.
    const tick = () => {
      if (open !== token) return;
      if (!token.video.isConnected) token.video = find() || token.video;
      const r = token.video.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        host.style.clipPath = hole(r);
        frame.place(r);
      }
      token.raf = win.requestAnimationFrame(tick);
    };
    tick();
  }

  return { show, close };
}
