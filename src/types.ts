/** A single meme template as returned by the Imgflip API. */
export interface MemeTemplate {
  id: string
  name: string
  url: string
  width: number
  height: number
}

/** Shape of `https://api.imgflip.com/get_memes`. */
export interface ImgflipResponse {
  success: boolean
  data: {
    memes: MemeTemplate[]
  }
}

/** Everything the preview needs to render the top and bottom captions. */
export interface MemeState {
  topText: string
  bottomText: string
  imageUrl: string
  topTextX: number
  topTextY: number
  bottomTextX: number
  bottomTextY: number
  /** Font size in rem. */
  fontSize: number
}

/** A user-added caption. Positions are percentages of the image box. */
export interface CustomTextBox {
  id: number
  text: string
  x: number
  y: number
  fontSize: number
}

/** Any draggable caption: a built-in one, or `custom-<id>`. */
export type DraggableKey = "topText" | "bottomText" | `custom-${number}`
