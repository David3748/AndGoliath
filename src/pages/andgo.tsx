import type { NextPage } from 'next';
import { motion } from 'framer-motion';
import SiteFrame from '../components/site/SiteFrame';
import GoBoard from '../components/andgo/GoBoard';
import { useAndGo } from '../components/andgo/useAndGo';
import c from '../components/comic/comic.module.css';
import g from '../styles/AndGo.module.css';

const AndGoPage: NextPage = () => {
  const {
    state,
    wrongMove,
    hintPoints,
    handleMove,
    showHint,
    pass,
    reset,
    loadRandomPuzzle,
  } = useAndGo();

  return (
    <SiteFrame title="&Go | Tsumego" description="Go puzzles from &Goliath." sky={{ kind: 'city', mood: 'night', seed: 4, clouds: false, reach: 0.34 }}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className={`${c.wrap} ${g.page}`}>
        <header className={g.side}>
          <span className={c.kicker}>Tsumego</span>
          <h1 className={g.name}><i>&amp;</i>Go</h1>
          <p className={g.lede}>
            {state.phase === 'loading' && 'Loading puzzle...'}
            {state.phase === 'puzzle' && 'Find the best move'}
            {state.phase === 'freeplay' && 'Keep playing!'}
            {state.phase === 'gameover' && 'Game over'}
          </p>

          <div className={g.status}>
            {state.phase === 'puzzle' && <span className={c.tag}>Black to play</span>}
            {state.phase === 'puzzle' && state.wrongAttempts > 0 && (
              <span className={`${g.note} ${g.wrong}`}>{state.wrongAttempts} wrong {state.wrongAttempts === 1 ? 'try' : 'tries'}</span>
            )}
            {state.phase === 'freeplay' && (
              <span className={g.note}>Captured: B {state.capturedCount.B} | W {state.capturedCount.W}</span>
            )}
            {state.phase === 'freeplay' && state.botThinking && <ThinkingDots />}
          </div>

          {state.phase === 'gameover' && state.scores && (
            <motion.div className={`${c.panel} ${g.score}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <p className={g.scoreHead}>Final Score</p>
              <div className={g.scoreRow}>
                <span className={state.scores.B > state.scores.W ? g.win : undefined}>Black: {state.scores.B}</span>
                <span className={state.scores.W > state.scores.B ? g.win : undefined}>White: {state.scores.W}</span>
              </div>
              <p className={g.scoreNote}>{state.scores.B > state.scores.W ? 'You win!' : 'White wins'} (White has 7 komi)</p>
            </motion.div>
          )}

          <div className={g.controls}>
            {state.phase === 'puzzle' && state.hintAvailable && (
              <button className={`${c.btnLine} ${g.hint}`} onClick={showHint}>Hint</button>
            )}
            {state.phase === 'freeplay' && (
              <>
                <button className={c.btnLine} onClick={pass} disabled={state.botThinking}>Pass</button>
                <button className={c.btnLine} onClick={loadRandomPuzzle}>Next Puzzle</button>
              </>
            )}
            {state.phase === 'gameover' && (
              <>
                <button className={c.btnLine} onClick={loadRandomPuzzle}>Next Puzzle</button>
                <button className={c.btnLine} onClick={reset}>Restart</button>
              </>
            )}
          </div>
        </header>

        <div className={`${c.panel} ${g.board}`}>
          {state.phase === 'loading' ? (
            <div className={g.loading}>
              <motion.div
                className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
            </div>
          ) : (
            <GoBoard
              board={state.board}
              onIntersectionClick={handleMove}
              lastMove={state.lastMove}
              hintPoints={hintPoints}
              wrongMove={wrongMove}
              capturingStones={[]}
              disabled={state.botThinking || state.phase === 'gameover'}
              playerColor="B"
            />
          )}
        </div>
      </motion.div>
    </SiteFrame>
  );
};

const ThinkingDots = () => (
  <motion.span className="inline-flex gap-1" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
    {[0, 1, 2].map(i => (
      <motion.span
        key={i}
        className="w-1.5 h-1.5 rounded-full bg-primary inline-block"
        animate={{ opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
      />
    ))}
  </motion.span>
);

export default AndGoPage;
