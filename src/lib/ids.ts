// EXPORTS: newId

/** 生成短且唯一的业务 id（时间前缀 + 随机段），便于按时间粗排 */
export function newId(prefix = 'id'): string {
  const time = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${time}${random}`;
}
