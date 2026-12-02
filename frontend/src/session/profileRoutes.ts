export const EDIT_PAGE = 'editar'

export function profileHash(page?: typeof EDIT_PAGE): string {
  return page ? `#perfil/${page}` : '#perfil'
}
