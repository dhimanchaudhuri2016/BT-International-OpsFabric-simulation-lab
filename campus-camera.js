const movementThreshold = 7
const keyPanStep = 48
const keyZoomStep = 0.2
const interactiveTarget = 'button, a[href], input, select, textarea, [contenteditable], [role="button"]'

function clamp(value, lower, upper) {
  return Math.min(upper, Math.max(lower, value))
}

export function attachCampusCamera(viewport, plane, { minZoom = 1, maxZoom = 2.6 } = {}) {
  const document = viewport.ownerDocument
  const window = document.defaultView
  let scale = minZoom
  let offsetX = 0
  let offsetY = 0
  let pointer = null
  let suppressClick = false
  let clickTimer = null

  const initialViewportStyle = {
    cursor: viewport.style.cursor,
    touchAction: viewport.style.touchAction,
    userSelect: viewport.style.userSelect,
  }
  const initialPlaneStyle = {
    transform: plane.style.transform,
    transformOrigin: plane.style.transformOrigin,
  }
  const addedTabIndex = !viewport.hasAttribute('tabindex')
  if (addedTabIndex) viewport.tabIndex = 0
  plane.style.transformOrigin = 'center center'
  plane.style.transform = 'translate(0px, 0px) scale(' + scale + ')'

  function measure() {
    const frame = viewport.getBoundingClientRect()
    const art = plane.getBoundingClientRect()
    const frameWidth = viewport.clientWidth || frame.width
    const frameHeight = viewport.clientHeight || frame.height
    const frameCenterX = frame.left + viewport.clientLeft + frameWidth / 2
    const frameCenterY = frame.top + viewport.clientTop + frameHeight / 2

    return {
      frameWidth,
      frameHeight,
      frameCenterX,
      frameCenterY,
      artWidth: art.width / scale,
      artHeight: art.height / scale,
      originX: art.left + art.width / 2 - offsetX - frameCenterX,
      originY: art.top + art.height / 2 - offsetY - frameCenterY,
    }
  }

  function render(nextScale, nextX, nextY, dimensions = measure()) {
    if (!dimensions.frameWidth || !dimensions.frameHeight || !dimensions.artWidth || !dimensions.artHeight) return
    const maxX = Math.max(0, (dimensions.artWidth * nextScale - dimensions.frameWidth) / 2)
    const maxY = Math.max(0, (dimensions.artHeight * nextScale - dimensions.frameHeight) / 2)
    offsetX = clamp(nextX, -maxX - dimensions.originX, maxX - dimensions.originX)
    offsetY = clamp(nextY, -maxY - dimensions.originY, maxY - dimensions.originY)
    scale = nextScale
    plane.style.transform = 'translate(' + offsetX + 'px, ' + offsetY + 'px) scale(' + scale + ')'
    viewport.style.touchAction = scale > minZoom ? 'none' : 'pan-y pinch-zoom'
  }

  function zoomAround(nextScale, clientX, clientY) {
    const dimensions = measure()
    const relativeX = clientX == null ? 0 : clientX - dimensions.frameCenterX
    const relativeY = clientY == null ? 0 : clientY - dimensions.frameCenterY
    const scaleRatio = nextScale / scale
    const nextX = relativeX - dimensions.originX - (relativeX - dimensions.originX - offsetX) * scaleRatio
    const nextY = relativeY - dimensions.originY - (relativeY - dimensions.originY - offsetY) * scaleRatio
    render(nextScale, nextX, nextY, dimensions)
  }

  function zoom(delta) {
    if (Number.isFinite(delta)) zoomAround(clamp(scale + delta, minZoom, maxZoom))
  }

  function focus(xPercent, yPercent, nextScale = scale) {
    if (![xPercent, yPercent, nextScale].every(Number.isFinite)) return
    const dimensions = measure()
    const zoomLevel = clamp(nextScale, minZoom, maxZoom)
    const nextX = (0.5 - clamp(xPercent, 0, 100) / 100) * dimensions.artWidth * zoomLevel - dimensions.originX
    const nextY = (0.5 - clamp(yPercent, 0, 100) / 100) * dimensions.artHeight * zoomLevel - dimensions.originY
    render(zoomLevel, nextX, nextY, dimensions)
  }

  function reset() {
    focus(50, 50, minZoom)
  }

  function clearSuppressedClick() {
    window.clearTimeout(clickTimer)
    suppressClick = false
  }

  function onPointerDown(event) {
    clearSuppressedClick()
    if (pointer || !event.isPrimary || event.button !== 0) return
    if (event.target !== viewport && !plane.contains(event.target)) return
    if (event.pointerType !== 'touch' && !event.target.closest(interactiveTarget)) viewport.focus({ preventScroll: true })
    const dimensions = measure()
    const hasHorizontalOverflow = dimensions.artWidth * scale > dimensions.frameWidth + 0.5
    const hasVerticalOverflow = dimensions.artHeight * scale > dimensions.frameHeight + 0.5
    if (!hasHorizontalOverflow && !hasVerticalOverflow) return

    pointer = {
      id: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      offsetX,
      offsetY,
      dragging: false,
    }
  }

  function onPointerMove(event) {
    if (!pointer || pointer.id !== event.pointerId) return
    const dx = event.clientX - pointer.clientX
    const dy = event.clientY - pointer.clientY
    if (!pointer.dragging) {
      if (Math.hypot(dx, dy) < movementThreshold) return
      pointer.dragging = true
      viewport.style.cursor = 'grabbing'
      viewport.style.userSelect = 'none'
      if (viewport.isConnected) viewport.setPointerCapture(event.pointerId)
    }
    event.preventDefault()
    render(scale, pointer.offsetX + dx, pointer.offsetY + dy)
  }

  function onPointerEnd(event) {
    if (!pointer || pointer.id !== event.pointerId) return
    if (pointer.dragging) {
      viewport.style.cursor = initialViewportStyle.cursor
      viewport.style.userSelect = initialViewportStyle.userSelect
      if (event.type === 'pointerup') {
        suppressClick = true
        clickTimer = window.setTimeout(clearSuppressedClick, 400)
      }
    }
    pointer = null
  }

  function onClick(event) {
    if (!suppressClick || event.detail === 0) return
    clearSuppressedClick()
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  function onWheel(event) {
    const modified = event.ctrlKey || event.metaKey
    if (!modified && document.activeElement !== viewport) return
    if (!event.deltaY) return
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1
    const adjustment = clamp(-event.deltaY * unit * 0.0025, -0.32, 0.32)
    const nextScale = clamp(scale + adjustment, minZoom, maxZoom)
    if (nextScale === scale && !modified) return
    event.preventDefault()
    zoomAround(nextScale, event.clientX, event.clientY)
  }

  function onKeyDown(event) {
    if (event.target !== viewport || event.ctrlKey || event.metaKey || event.altKey) return
    const shifts = {
      ArrowLeft: [keyPanStep, 0],
      ArrowRight: [-keyPanStep, 0],
      ArrowUp: [0, keyPanStep],
      ArrowDown: [0, -keyPanStep],
    }
    if (Object.hasOwn(shifts, event.key)) {
      const [dx, dy] = shifts[event.key]
      const dimensions = measure()
      if (dx && dimensions.artWidth * scale <= dimensions.frameWidth + 0.5) return
      if (dy && dimensions.artHeight * scale <= dimensions.frameHeight + 0.5) return
      render(scale, offsetX + dx, offsetY + dy, dimensions)
    } else if (event.key === '+' || event.key === '=') {
      zoom(keyZoomStep)
    } else if (event.key === '-') {
      zoom(-keyZoomStep)
    } else if (event.key === '0') {
      reset()
    } else {
      return
    }
    event.preventDefault()
  }

  function resize() {
    render(scale, offsetX, offsetY)
  }

  function preventNativeDrag(event) {
    if (plane.contains(event.target)) event.preventDefault()
  }

  viewport.addEventListener('pointerdown', onPointerDown)
  viewport.addEventListener('dragstart', preventNativeDrag)
  viewport.addEventListener('click', onClick, true)
  viewport.addEventListener('wheel', onWheel, { passive: false })
  viewport.addEventListener('keydown', onKeyDown)
  window.addEventListener('pointermove', onPointerMove, { passive: false })
  window.addEventListener('pointerup', onPointerEnd)
  window.addEventListener('pointercancel', onPointerEnd)
  window.addEventListener('resize', resize)
  const observer = window.ResizeObserver ? new window.ResizeObserver(resize) : null
  observer?.observe(viewport)
  observer?.observe(plane)
  reset()

  function destroy() {
    viewport.removeEventListener('pointerdown', onPointerDown)
    viewport.removeEventListener('dragstart', preventNativeDrag)
    viewport.removeEventListener('click', onClick, true)
    viewport.removeEventListener('wheel', onWheel)
    viewport.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerEnd)
    window.removeEventListener('pointercancel', onPointerEnd)
    window.removeEventListener('resize', resize)
    observer?.disconnect()
    if (pointer && viewport.hasPointerCapture(pointer.id)) viewport.releasePointerCapture(pointer.id)
    pointer = null
    clearSuppressedClick()
    Object.assign(viewport.style, initialViewportStyle)
    Object.assign(plane.style, initialPlaneStyle)
    if (addedTabIndex) viewport.removeAttribute('tabindex')
  }

  return { zoom, focus, reset, destroy }
}
