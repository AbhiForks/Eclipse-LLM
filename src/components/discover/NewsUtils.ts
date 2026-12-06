/** Outbound links for categories that fall back to offline data. */
export const getGoogleNewsUrl = (category: string) => {
  switch (category) {
    case 'tech':
    case 'for-you':
      return 'https://news.google.com/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGRqTVhZU0FtVnVHZ0pWVXlnQVAB'
    case 'finance':
      return 'https://news.google.com/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGx6TVdZU0FtVnVHZ0pWVXlnQVAB'
    case 'arts':
      return 'https://news.google.com/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNREpxYW5RU0FtVnVHZ0pWVXlnQVAB'
    case 'sports':
      return 'https://news.google.com/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRFp1ZEdvU0FtVnVHZ0pWVXlnQVAB'
    case 'top':
      return 'https://news.google.com/topstories'
    default:
      return 'https://news.google.com'
  }
}
