
import { MetadataRoute } from 'next'
 
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Zemen Bank EPMO',
    short_name: 'Zemen Bank EPMO',
    description: 'A project management solution to assign tasks and manage activity online.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#D02149',
    icons: [
      {
        src: '/img/logo.svg',
        sizes: '192x192',
        type: 'image/svg+xml'
      },
      {
        src: '/img/logo.svg',
        sizes: '512x512',
        type: 'image/svg+xml'
      }
    ],
  }
}
