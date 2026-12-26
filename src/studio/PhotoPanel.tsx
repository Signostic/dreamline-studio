import { useState } from 'react'
import { Range } from '../components/ui'
import { isMostlyGrey } from '../data/photos'
import { readFile } from '../lib/file'
import type { LibraryPhoto, PhotoState } from '../types'

export function PhotoPanel({ spaces, photo, slot, library, onSlot, onLibrary, onPick, onRemove, onPhoto, onAdd }: {
  /** The photo spaces on this page, as places in the page's photo list. */
  spaces: number[]
  onAdd: () => void
  photo: PhotoState
  slot: number
  library: LibraryPhoto[]
  onSlot: (slot: number) => void
  onLibrary: (update: (current: LibraryPhoto[]) => LibraryPhoto[]) => void
  onPick: (item: LibraryPhoto) => void
  onRemove: (item: LibraryPhoto) => void
  onPhoto: (partial: Partial<PhotoState>) => void
}) {
  const [greyWarn, setGreyWarn] = useState('')
  const [over, setOver] = useState(false)

  async function ingestFiles(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => {
      const name = f.name.toLowerCase()
      return (
        f.type.startsWith('image/') ||
        name.endsWith('.webp') ||
        name.endsWith('.png') ||
        name.endsWith('.jpg') ||
        name.endsWith('.jpeg') ||
        name.endsWith('.avif')
      )
    })
    for (const file of list) {
      const src = await readFile(file)
      const item: LibraryPhoto = {
        id: `custom-${Date.now()}-${file.name}`,
        name: file.name,
        src,
        skyGardens: false,
        custom: true,
      }
      onLibrary((prev) => [item, ...prev])
      onPick(item)
      if (await isMostlyGrey(src)) {
        setGreyWarn('This upload looks greyscale. Dreamline photos stay full colour, dusk, lights on.')
      } else {
        setGreyWarn('')
      }
    }
  }

  return (
            <div className="panel-block">
              <h3>Photo</h3>
              <button type="button" className="ghost wide" onClick={onAdd}>Add another photo to this page</button>
              {spaces.length === 0 ? (
                <p className="hint">This layout has no photo of its own.</p>
              ) : (
                <>
                  {spaces.length > 1 ? (
                    <div className="choice-row" style={{ marginBottom: 12 }}>
                      {spaces.map((space, i) => (
                        <button
                          key={space}
                          type="button"
                          className={slot === space ? 'is-on' : ''}
                          onClick={() => onSlot(space)}
                        >
                          Photo {i + 1}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <div
                    className={`drop${over ? ' is-over' : ''}`}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setOver(true)
                    }}
                    onDragLeave={() => setOver(false)}
                    onDrop={(e) => {
                      e.preventDefault()
                      setOver(false)
                      void ingestFiles(e.dataTransfer.files)
                    }}
                  >
                    Drop photos here, including WebP, or
                    <div style={{ marginTop: 8 }}>
                      <label className="ghost" style={{ display: 'inline-block' }}>
                        Choose a file
                        <input
                          type="file"
                          accept="image/webp,image/png,image/jpeg,image/avif,.webp,.png,.jpg,.jpeg"
                          multiple
                          hidden
                          onChange={(e) => {
                            if (e.target.files) void ingestFiles(e.target.files)
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  {greyWarn ? <p className="warn">{greyWarn}</p> : null}
                  <div className="photo-grid">
                    {library.map((item) => (
                      <div key={item.id} className={`photo-thumb${photo?.src === item.src ? ' is-on' : ''}`}>
                        <button type="button" className="photo-pick" onClick={() => onPick(item)}>
                          <img src={item.src} alt="" />
                          <span>{item.name}</span>
                        </button>
                        <button
                          type="button"
                          className="photo-delete"
                          aria-label={`Delete ${item.name}`}
                          onClick={(event) => {
                            event.stopPropagation()
                            onRemove(item)
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  <Range label={`Focal point X ${Math.round(photo.focalX)}%`} min={0} max={100} value={photo.focalX} onChange={(n) => onPhoto({ focalX: n })} />
                  <Range label={`Focal point Y ${Math.round(photo.focalY)}%`} min={0} max={100} value={photo.focalY} onChange={(n) => onPhoto({ focalY: n })} />
                  <Range label={`Zoom ${Math.round(photo.zoom)}%`} min={100} max={200} value={photo.zoom} onChange={(n) => onPhoto({ zoom: n })} />
                  <p className="hint">Drag the photo on the artboard to pan the crop.</p>
                </>
              )}
            </div>
  )
}
