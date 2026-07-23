/************************************************************************************
 * FileName: SoccerMessages.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:14:37
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
/** Port of SoccerMessages.h */
export enum MessageType {
    Msg_ReceiveBall = 0,
    Msg_PassToMe = 1,
    Msg_SupportAttacker = 2,
    Msg_GoHome = 3,
    Msg_Wait = 4,
}

export function MessageToString(msg: number): string {
    switch (msg) {
        case MessageType.Msg_ReceiveBall:
            return 'Msg_ReceiveBall';
        case MessageType.Msg_PassToMe:
            return 'Msg_PassToMe';
        case MessageType.Msg_SupportAttacker:
            return 'Msg_SupportAttacker';
        case MessageType.Msg_GoHome:
            return 'Msg_GoHome';
        case MessageType.Msg_Wait:
            return 'Msg_Wait';
        default:
            return 'INVALID MESSAGE!!';
    }
}
