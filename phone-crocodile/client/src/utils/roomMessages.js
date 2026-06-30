export function getRoomStatusMessage(reason, roomId) {
  switch (reason) {
    case 'invalid_room':
      return {
        title: 'Комната не найдена',
        text: roomId
          ? `Комната «${roomId}» не существует или уже удалена.`
          : 'Проверьте код комнаты и попробуйте снова.',
      };
    case 'manual':
      return {
        title: 'Комната закрыта',
        text: 'Организатор завершил сессию. Создайте новую комнату для следующей игры.',
      };
    case 'closed':
    default:
      return {
        title: 'Комната недоступна',
        text: 'Сессия завершена. Создайте новую комнату на главной странице.',
      };
  }
}
