export default defineEventHandler((event) => {
  const id = getRouterParam(event, 'id')
  const book = readBook(String(id))
  if (!book) throw createError({ statusCode: 404, statusMessage: 'Book not found' })
  return book
})
