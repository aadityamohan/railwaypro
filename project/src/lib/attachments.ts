// Photos and bills live inside their Firestore record, so they work offline and need no paid
// Storage plan. The record's own access rules cover them.
// ponytail: every list load carries its photos; move to Firebase Storage past a few hundred.
const MAX_IMAGE = 250_000 // characters of base64
const MAX_PDF = 500_000 // bytes; a record holds 1 MiB in all

/** Shrinks a photo, or takes a small PDF as it is. Throws a message fit to show. */
export async function toDataUrl(file: File): Promise<string> {
  if (file.type === 'application/pdf') {
    if (file.size > MAX_PDF) throw new Error('The PDF is over 500 KB. Add a photo of the bill instead.')
    return new Promise((done, fail) => {
      const reader = new FileReader()
      reader.onload = () => done(reader.result as string)
      reader.onerror = () => fail(new Error('The PDF could not be read.'))
      reader.readAsDataURL(file)
    })
  }

  const image = await createImageBitmap(file).catch(() => {
    throw new Error('This photo format is not supported. Use a JPG or PNG.')
  })
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  for (let edge = 1600; ; edge *= 0.75) {
    const scale = Math.min(1, edge / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    ctx.fillStyle = '#fff' // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.8, 0.6]) {
      const url = canvas.toDataURL('image/jpeg', quality)
      if (url.length <= MAX_IMAGE) return url
    }
  }
}

/** Only these open in a tab: anything else in a record could run as a page on this site. */
export const canOpen = (url: string) => /^(https:\/\/|data:(image\/(jpeg|png|webp)|application\/pdf);base64,)/.test(url)
