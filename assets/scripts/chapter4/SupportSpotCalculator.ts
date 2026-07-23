/************************************************************************************
 * FileName: SupportSpotCalculator.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:15:51
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vector2D} from '../common/math/Vector2D';
import {Regulator} from './Regulator';
import {Prm} from './SoccerParams';
import {team_color} from './TeamStates';
import {Vec2DDistance} from './geometry';
import type {SoccerTeam} from './SoccerTeam';

interface SupportSpot {
    vPos: Vector2D;
    dScore: number;
}

/** Port of SupportSpotCalculator.h / SupportSpotCalculator.cpp */
export class SupportSpotCalculator {
    private pTeam: SoccerTeam;
    private Spots: SupportSpot[] = [];
    private pBestSupportingSpot: SupportSpot | null = null;
    private pRegulator: Regulator;

    constructor(numX: number, numY: number, team: SoccerTeam) {
        this.pTeam = team;
        const PlayingField = team.Pitch()!.PlayingArea()!;
        const HeightOfSSRegion = PlayingField.Height() * 0.8;
        const WidthOfSSRegion = PlayingField.Width() * 0.9;
        const SliceX = WidthOfSSRegion / numX;
        const SliceY = HeightOfSSRegion / numY;
        const left = PlayingField.Left() + (PlayingField.Width() - WidthOfSSRegion) / 2.0 + SliceX / 2.0;
        const right = PlayingField.Right() - (PlayingField.Width() - WidthOfSSRegion) / 2.0 - SliceX / 2.0;
        const top = PlayingField.Top() + (PlayingField.Height() - HeightOfSSRegion) / 2.0 + SliceY / 2.0;

        for (let x = 0; x < numX / 2 - 1; ++x) {
            for (let y = 0; y < numY; ++y) {
                if (team.Color() === team_color.blue) {
                    this.Spots.push({vPos: new Vector2D(left + x * SliceX, top + y * SliceY), dScore: 0.0});
                } else {
                    this.Spots.push({vPos: new Vector2D(right - x * SliceX, top + y * SliceY), dScore: 0.0});
                }
            }
        }
        this.pRegulator = new Regulator(Prm.SupportSpotUpdateFreq);
    }

    DetermineBestSupportingPosition(): Vector2D {
        if (!this.pRegulator.isReady() && this.pBestSupportingSpot) {
            return this.pBestSupportingSpot.vPos.clone();
        }
        this.pBestSupportingSpot = null;
        let BestScoreSoFar = 0.0;
        const cp = this.pTeam.ControllingPlayer();
        if (!cp) return new Vector2D();

        for (const curSpot of this.Spots) {
            curSpot.dScore = 1.0;
            if (this.pTeam.isPassSafeFromAllOpponents(cp.Pos(), curSpot.vPos, null, Prm.MaxPassingForce)) {
                curSpot.dScore += Prm.Spot_PassSafeScore;
            }
            if (this.pTeam.CanShoot(curSpot.vPos, Prm.MaxShootingForce)) {
                curSpot.dScore += Prm.Spot_CanScoreFromPositionScore;
            }
            if (this.pTeam.SupportingPlayer()) {
                const OptimalDistance = 200.0;
                const dist = Vec2DDistance(cp.Pos(), curSpot.vPos);
                const temp = Math.abs(OptimalDistance - dist);
                if (temp < OptimalDistance) {
                    curSpot.dScore += Prm.Spot_DistFromControllingPlayerScore
                        * (OptimalDistance - temp) / OptimalDistance;
                }
            }
            if (curSpot.dScore > BestScoreSoFar) {
                BestScoreSoFar = curSpot.dScore;
                this.pBestSupportingSpot = curSpot;
            }
        }
        return this.pBestSupportingSpot ? this.pBestSupportingSpot.vPos.clone() : new Vector2D();
    }

    GetBestSupportingSpot(): Vector2D {
        if (this.pBestSupportingSpot) return this.pBestSupportingSpot.vPos.clone();
        return this.DetermineBestSupportingPosition();
    }

    GetSpotsForRender(): { pos: Vector2D; score: number; best: boolean }[] {
        return this.Spots.map((s) => ({
            pos: s.vPos.clone(),
            score: s.dScore,
            best: s === this.pBestSupportingSpot,
        }));
    }
}
