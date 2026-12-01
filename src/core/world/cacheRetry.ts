/**
 * Las cachés de imágenes de 3d-tiles-renderer 0.5.4 (DataCache: las fotos de la ortofoto y las
 * regiones que se componen con ellas) guardan la promesa rechazada de una descarga que falló y la
 * devuelven a todo el que vuelva a pedir esa imagen mientras alguien la tenga reservada. Como una
 * foto la comparten varias teselas, en la práctica no se soltaba nunca: un corte de red de un
 * segundo dejaba ese trozo de suelo sin ortofoto para toda la partida, por mucho que se
 * reintentara la tesela (World.retryFailed).
 *
 * Aquí, si al reservar una imagen la caché devuelve una descarga que ya falló, se vuelve a
 * descargar en la misma entrada (mismas reservas: la cuenta de quién la usa no cambia). Antes se
 * deshace lo que dejó a medias el intento fallido (`disposeItem(null)`, como hace la propia caché
 * al soltar una entrada fallida: la región suelta las fotos que había reservado).
 */

/** descargas que terminaron en error (no las canceladas) */
const failed = new WeakSet<Promise<unknown>>()

/** cancelada (también la entrada que se suelta: DataCacheItemRemovedError es un AbortError) */
function isCancel(err: any): boolean {
  return err?.name === 'AbortError'
}

function track(p: unknown): void {
  if (p instanceof Promise) p.catch((err) => { if (!isCancel(err)) failed.add(p) })
}

/** Parchea (una vez) el prototipo de DataCache del que hereda `cache`. */
export function retryFailedCacheItems(cache: object | null | undefined): void {
  let proto = cache ? Object.getPrototypeOf(cache) : null
  while (proto && !Object.prototype.hasOwnProperty.call(proto, 'lock')) proto = Object.getPrototypeOf(proto)
  if (!proto || proto.__retryFailed || typeof proto.lock !== 'function' || typeof proto.fetchItem !== 'function') return
  const lock = proto.lock
  proto.__retryFailed = true
  proto.lock = function (this: any, ...args: unknown[]) {
    const r = lock.apply(this, args)
    if (!(r instanceof Promise)) return r
    if (!failed.has(r)) {
      track(r)
      return r
    }
    // la entrada guarda una descarga fallida: se repite en su sitio
    const info = Object.values(this.cache as Record<string, any>).find((i: any) => i.result === r)
    if (!info) return r
    try {
      this.disposeItem(null, info.args)
    } catch {
      // (lo que no se pudo deshacer ya no estaba)
    }
    const ac = new AbortController()
    info.abortController = ac
    info.bytes = 0
    this.active++
    let res = this.fetchItem(info.args, ac.signal)
    if (res instanceof Promise) {
      res = res
        .then((item: unknown) => {
          ac.signal.throwIfAborted()
          info.result = item
          info.bytes = this.getMemoryUsage(item)
          this.cachedBytes += info.bytes
          return item
        })
        .finally(() => {
          this.active--
        })
      track(res)
    } else {
      this.active--
      info.bytes = this.getMemoryUsage(res)
      this.cachedBytes += info.bytes
    }
    info.result = res
    return res
  }
}
