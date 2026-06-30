export const DEFAULT_SPEAKER = 'Спикер';

export function getRoomStatusMessage(reason, roomId) {
  switch (reason) {
    case 'invalid_room':
    case 'no_room':
      return {
        title: 'Комната не найдена',
        text: roomId
          ? `Комната «${roomId}» не существует или уже закрыта.`
          : 'Проверьте код комнаты и попробуйте снова.',
      };
    case 'manual':
      return {
        title: 'Комната закрыта',
        text: 'Организатор завершил мероприятие.',
      };
    case 'inactivity':
      return {
        title: 'Комната закрыта',
        text: 'Комната была закрыта из‑за неактивности.',
      };
    default:
      return {
        title: 'Комната недоступна',
        text: 'Соединение с комнатой прервано.',
      };
  }
}
