export const ROOM_CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;

export function roomPath(code: string | null | undefined): string {
  return code ? `/r/${code}` : "/";
}
