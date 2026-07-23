/************************************************************************************
 * FileName: MessageTypes.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 15:44:52
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
export enum message_type {
    Msg_HiHoneyImHome = 0,
    Msg_StewReady = 1,
}

export function MsgToStr(msg: number): string {
    switch (msg) {
        case message_type.Msg_HiHoneyImHome:
            return 'HiHoneyImHome';
        case message_type.Msg_StewReady:
            return 'StewReady';
        default:
            return 'Not recognized!';
    }
}
