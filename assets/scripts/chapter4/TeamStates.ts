/************************************************************************************
 * FileName: TeamStates.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:16:00
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {State} from '../common/fsm/State';
import {TeamSize} from './constants';
import type {SoccerTeam} from './SoccerTeam';

/** Port of TeamStates.h / TeamStates.cpp */

function ChangePlayerHomeRegions(team: SoccerTeam, NewRegions: number[]): void {
    for (let plyr = 0; plyr < TeamSize; ++plyr) {
        team.SetPlayerHomeRegion(plyr, NewRegions[plyr]);
    }
}

export const Attacking: State<SoccerTeam> = {
    name: 'Attacking',
    Enter(team: SoccerTeam): void {
        const BlueRegions = [1, 12, 14, 6, 4];
        const RedRegions = [16, 3, 5, 9, 13];
        if (team.Color() === team_color.blue) {
            ChangePlayerHomeRegions(team, BlueRegions);
        } else {
            ChangePlayerHomeRegions(team, RedRegions);
        }
        team.UpdateTargetsOfWaitingPlayers();
    },
    Execute(team: SoccerTeam): void {
        if (!team.InControl()) {
            team.GetFSM().ChangeState(Defending);
            return;
        }
        team.DetermineBestSupportingPosition();
    },
    Exit(team: SoccerTeam): void {
        team.SetSupportingPlayer(null);
    },
    OnMessage(): boolean {
        return false;
    },
};

export const Defending: State<SoccerTeam> = {
    name: 'Defending',
    Enter(team: SoccerTeam): void {
        const BlueRegions = [1, 6, 8, 3, 5];
        const RedRegions = [16, 9, 11, 12, 14];
        if (team.Color() === team_color.blue) {
            ChangePlayerHomeRegions(team, BlueRegions);
        } else {
            ChangePlayerHomeRegions(team, RedRegions);
        }
        team.UpdateTargetsOfWaitingPlayers();
    },
    Execute(team: SoccerTeam): void {
        if (team.InControl()) {
            team.GetFSM().ChangeState(Attacking);
        }
    },
    Exit(_team: SoccerTeam): void {
    },
    OnMessage(): boolean {
        return false;
    },
};

export const PrepareForKickOff: State<SoccerTeam> = {
    name: 'PrepareForKickOff',
    Enter(team: SoccerTeam): void {
        team.SetControllingPlayer(null);
        team.SetSupportingPlayer(null);
        team.SetReceiver(null);
        team.SetPlayerClosestToBall(null);
        team.ReturnAllFieldPlayersToHome();
    },
    Execute(team: SoccerTeam): void {
        if (team.AllPlayersAtHome() && team.Opponents()!.AllPlayersAtHome()) {
            team.GetFSM().ChangeState(Defending);
        }
    },
    Exit(team: SoccerTeam): void {
        team.Pitch()!.SetGameOn();
    },
    OnMessage(): boolean {
        return false;
    },
};

export enum team_color {
    blue,
    red,
}
