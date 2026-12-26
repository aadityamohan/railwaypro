import { useEffect, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { Button } from './Button'

interface ImageUploadProps {
  label: string
  /** URL already saved */
  saved?: string
  file: File | null
  onChange: (file: File | null) => void
  /** bills may also be a PDF */
  pdf?: boolean
}

export function ImageUpload({ label, saved, file, onChange, pdf }: ImageUploadProps) {
  const [preview, setPreview] = useState('')

  useEffect(() => {
    if (!file?.type.startsWith('image/')) return setPreview('')
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function pick(next?: File) {
    if (!next) return
    if (next.type.startsWith('image/') || (pdf && next.type === 'application/pdf')) onChange(next)
    else toast.error(pdf ? 'Choose a photo or a PDF' : 'Choose a photo')
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="text-[15px] font-semibold">{label}</span>
      {!file && saved && <Attachment url={saved} label={label} />}
      {preview && <img src={preview} alt="" className="h-40 w-full rounded border border-rule object-cover" />}
      <div className="flex items-center gap-3">
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]) }}
          className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded border border-dashed border-[#7C888A] px-3 text-[15px] hover:border-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-ink"
        >
          <ImagePlus size={18} className="flex-none" />
          <span className="truncate">{file ? file.name : `${saved ? 'Replace' : 'Add'} ${pdf ? 'photo or PDF' : 'photo'}`}</span>
          <input type="file" className="sr-only" accept={pdf ? 'image/*,.pdf' : 'image/*'} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {file && <Button variant="secondary" onClick={() => onChange(null)}>Remove</Button>}
      </div>
    </div>
  )
}

/** A saved photo or bill. A PDF has no thumbnail, so the link is always there. */
export function Attachment({ url, label }: { url: string; label: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="link flex min-h-11 flex-col justify-center gap-1">
      <img src={url} alt="" className="h-36 w-full rounded border border-rule object-cover" onError={(e) => e.currentTarget.remove()} />
      Open {label.toLowerCase()}
    </a>
  )
}
