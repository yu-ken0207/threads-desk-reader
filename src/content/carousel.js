// Photo/video carousels in a post: horizontally scrolling blocks inside the card.
export function carousels(card) {
  return [...card.querySelectorAll('div')].filter(el => el.scrollWidth > el.clientWidth + 20
    && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX));
}

// Moves the first carousel one slide (its visible width) to the right, back to the start at the end.
export function nextSlide(card) {
  const el = carousels(card)[0];
  if (!el) return;
  el.scrollLeft = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 ? 0 : el.scrollLeft + el.clientWidth;
}
