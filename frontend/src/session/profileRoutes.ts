export const EDIT_PAGE = 'editar'
export const APPEARANCE_PAGE = 'aparencia'

export function profileHash(page?: typeof EDIT_PAGE | typeof APPEARANCE_PAGE): string {
  return page ? `#perfil/${page}` : '#perfil'
}
