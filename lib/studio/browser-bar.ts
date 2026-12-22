// The top of a browser window, drawn on a canvas. The studio's preview and the downloaded
// image both draw it here, so the preview shows the window the image has.

export const BAR_HEIGHT = 44
const ADDRESS = "asknanci.ai"

export function drawBrowserBar(ctx: CanvasRenderingContext2D, width: number) {
  const middle = BAR_HEIGHT / 2
  ctx.fillStyle = "#f8f8f8"
  ctx.fillRect(0, 0, width, BAR_HEIGHT)

  for (const [i, color] of ["#ec6a5e", "#f4bf4f", "#61c554"].entries()) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(26 + i * 20, middle, 6, 0, Math.PI * 2)
    ctx.fill()
  }

  // Leaves the window buttons clear on a phone.
  const field = { width: Math.min(234, width - 168), height: 27 }
  const left = (width - field.width) / 2
  ctx.strokeStyle = "#d9d9d9"
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(left, middle - field.height / 2, field.width, field.height, 6)
  ctx.stroke()

  ctx.font = "13px ui-sans-serif, system-ui, sans-serif"
  ctx.textBaseline = "middle"
  const lockWidth = 14
  const textLeft = (width - ctx.measureText(ADDRESS).width - lockWidth) / 2 + lockWidth
  ctx.fillStyle = "#4a4a4a"
  ctx.fillText(ADDRESS, textLeft, middle + 0.5)

  const lock = textLeft - lockWidth
  ctx.fillStyle = "#8e8e8e"
  ctx.strokeStyle = "#8e8e8e"
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.roundRect(lock, middle - 1, 8, 6.5, 1.2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(lock + 1.8, middle - 1)
  ctx.lineTo(lock + 1.8, middle - 3)
  ctx.arc(lock + 4, middle - 3, 2.2, Math.PI, 0)
  ctx.lineTo(lock + 6.2, middle - 1)
  ctx.stroke()

  const reload = { x: left + field.width - 12, y: middle + 0.5, radius: 4.8 }
  ctx.strokeStyle = "#6b6b6b"
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  ctx.beginPath()
  ctx.arc(reload.x, reload.y, reload.radius, 0, Math.PI * 1.5)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(reload.x - 0.5, reload.y - reload.radius - 2.4)
  ctx.lineTo(reload.x + 2, reload.y - reload.radius)
  ctx.lineTo(reload.x - 0.5, reload.y - reload.radius + 2.4)
  ctx.stroke()
}
