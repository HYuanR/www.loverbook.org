import UIkit from 'uikit'
import UIkitIcons from 'uikit/dist/js/uikit-icons'

export default defineNuxtPlugin(() => {
  if (import.meta.client) {
    UIkit.use(UIkitIcons)
    window.UIkit = UIkit
  }
})
