/************************************************************************************
 * FileName: SoccerPitch.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:15:09
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../common/math/Vector2D';
import {Wall2D} from '../common/geometry/Wall2D';
import {Region} from './Region';
import {Goal} from './Goal';
import {SoccerBall} from './SoccerBall';
import {SoccerTeam, team_color} from './SoccerTeam';
import {Prm} from './SoccerParams';
import {NumRegionsHorizontal, NumRegionsVertical, WindowHeight, WindowWidth,} from './constants';
import {Defending, PrepareForKickOff} from './TeamStates';

/** Port of SoccerPitch.h / SoccerPitch.cpp */
export class SoccerPitch {
    private pBall: SoccerBall;
    private pRedTeam: SoccerTeam;
    private pBlueTeam: SoccerTeam;
    private pRedGoal: Goal;
    private pBlueGoal: Goal;
    private vecWalls: Wall2D[] = [];
    private pPlayingArea: Region;
    private Regions: Region[] = [];
    private bGoalKeeperHasBall = false;
    private bGameOn = true;
    private bPaused = false;
    private cxClient: number;
    private cyClient: number;

    constructor(cxClient = WindowWidth, cyClient = WindowHeight) {
        this.cxClient = cxClient;
        this.cyClient = cyClient;
        this.pPlayingArea = new Region(20, 20, cxClient - 20, cyClient - 20);
        this.CreateRegions(
            this.pPlayingArea.Width() / NumRegionsHorizontal,
            this.pPlayingArea.Height() / NumRegionsVertical,
        );

        this.pRedGoal = new Goal(
            new Vector2D(this.pPlayingArea.Left(), (cyClient - Prm.GoalWidth) / 2),
            new Vector2D(this.pPlayingArea.Left(), cyClient - (cyClient - Prm.GoalWidth) / 2),
            new Vector2D(1, 0),
        );
        this.pBlueGoal = new Goal(
            new Vector2D(this.pPlayingArea.Right(), (cyClient - Prm.GoalWidth) / 2),
            new Vector2D(this.pPlayingArea.Right(), cyClient - (cyClient - Prm.GoalWidth) / 2),
            new Vector2D(-1, 0),
        );

        this.pBall = new SoccerBall(
            new Vector2D(cxClient / 2.0, cyClient / 2.0),
            Prm.BallSize, Prm.BallMass, this.vecWalls,
        );

        this.pRedTeam = new SoccerTeam(this.pRedGoal, this.pBlueGoal, this, team_color.red);
        this.pBlueTeam = new SoccerTeam(this.pBlueGoal, this.pRedGoal, this, team_color.blue);
        this.pRedTeam.SetOpponents(this.pBlueTeam);
        this.pBlueTeam.SetOpponents(this.pRedTeam);
        // Apply defending home-region layout / waiting targets once opponents exist
        Defending.Enter(this.pRedTeam);
        Defending.Enter(this.pBlueTeam);

        const TopLeft = new Vector2D(this.pPlayingArea.Left(), this.pPlayingArea.Top());
        const TopRight = new Vector2D(this.pPlayingArea.Right(), this.pPlayingArea.Top());
        const BottomRight = new Vector2D(this.pPlayingArea.Right(), this.pPlayingArea.Bottom());
        const BottomLeft = new Vector2D(this.pPlayingArea.Left(), this.pPlayingArea.Bottom());

        this.vecWalls.push(new Wall2D(BottomLeft, this.pRedGoal.RightPost()));
        this.vecWalls.push(new Wall2D(this.pRedGoal.LeftPost(), TopLeft));
        this.vecWalls.push(new Wall2D(TopLeft, TopRight));
        this.vecWalls.push(new Wall2D(TopRight, this.pBlueGoal.LeftPost()));
        this.vecWalls.push(new Wall2D(this.pBlueGoal.RightPost(), BottomRight));
        this.vecWalls.push(new Wall2D(BottomRight, BottomLeft));
    }

    Update(): void {
        if (this.bPaused) return;
        this.pBall.Update();
        this.pRedTeam.Update();
        this.pBlueTeam.Update();

        if (this.pBlueGoal.Scored(this.pBall) || this.pRedGoal.Scored(this.pBall)) {
            this.bGameOn = false;
            this.pBall.PlaceAtPosition(new Vector2D(this.cxClient / 2.0, this.cyClient / 2.0));
            this.pRedTeam.GetFSM().ChangeState(PrepareForKickOff);
            this.pBlueTeam.GetFSM().ChangeState(PrepareForKickOff);
        }
    }

    private CreateRegions(width: number, height: number): void {
        let idx = NumRegionsHorizontal * NumRegionsVertical - 1;
        for (let col = 0; col < NumRegionsHorizontal; ++col) {
            for (let row = 0; row < NumRegionsVertical; ++row) {
                this.Regions[idx] = new Region(
                    this.pPlayingArea.Left() + col * width,
                    this.pPlayingArea.Top() + row * height,
                    this.pPlayingArea.Left() + (col + 1) * width,
                    this.pPlayingArea.Top() + (row + 1) * height,
                    idx,
                );
                idx--;
            }
        }
    }

    TogglePause(): void {
        this.bPaused = !this.bPaused;
    }

    Paused(): boolean {
        return this.bPaused;
    }

    cxClientSize(): number {
        return this.cxClient;
    }

    cyClientSize(): number {
        return this.cyClient;
    }

    GoalKeeperHasBall(): boolean {
        return this.bGoalKeeperHasBall;
    }

    SetGoalKeeperHasBall(b: boolean): void {
        this.bGoalKeeperHasBall = b;
    }

    PlayingArea(): Region {
        return this.pPlayingArea;
    }

    Walls(): Wall2D[] {
        return this.vecWalls;
    }

    Ball(): SoccerBall {
        return this.pBall;
    }

    GetRegionFromIndex(idx: number): Region | null {
        if (idx < 0 || idx >= this.Regions.length) return null;
        return this.Regions[idx];
    }

    GameOn(): boolean {
        return this.bGameOn;
    }

    SetGameOn(): void {
        this.bGameOn = true;
    }

    SetGameOff(): void {
        this.bGameOn = false;
    }

    RedTeam(): SoccerTeam {
        return this.pRedTeam;
    }

    BlueTeam(): SoccerTeam {
        return this.pBlueTeam;
    }

    RedGoal(): Goal {
        return this.pRedGoal;
    }

    BlueGoal(): Goal {
        return this.pBlueGoal;
    }

    RegionsList(): Region[] {
        return this.Regions;
    }
}
