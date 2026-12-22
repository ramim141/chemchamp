import React, { useState, useEffect, useRef } from "react";
import {
  Swords,
  Timer,
  Trophy,
  X,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Share2,
  MessageCircle,
  Users,
  Loader2,
  Radio,
} from "lucide-react";
import { fireConfetti as confetti } from "../../utils/confetti";
import { useAuth } from "../../context/AuthContext";
import KaTeXMath from "../common/KaTeXMath";
import { soundService } from "../../services/soundService";
import { duelService } from "../../services/duelService";

const ROUND_SECONDS = 12;

export default function QuizBattleRunner({
  questions = [],
  opponentName = "লাইভ প্রতিযোগী",
  roomCode = "",
  isLiveRoom = false,
  playerRole = "host", // "host" | "guest"
  initialRoomData = null,
  onClose,
  onDuelFinish,
}) {
  const { user, profile, syncUserProfile } = useAuth();

  // Live room state (when isLiveRoom is true)
  const [liveMode, setLiveMode] = useState(Boolean(isLiveRoom && roomCode));
  const [roomData, setRoomData] = useState(initialRoomData);
  const [roomError, setRoomError] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Match play state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userScore, setUserScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [selectedOption, setSelectedOption] = useState(null);
  const [showRoundResult, setShowRoundResult] = useState(false);
  const [myFinished, setMyFinished] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [waitElapsed, setWaitElapsed] = useState(0);

  const xpSyncedRef = useRef(false);
  const roundTimerTimeoutRef = useRef(null);

  // Active question list: in live room, always use roomData.questions so host & guest see exact same questions
  const activeQuestions =
    liveMode && Array.isArray(roomData?.questions) && roomData.questions.length > 0
      ? roomData.questions
      : questions;

  const currentQ = activeQuestions[currentIdx] || activeQuestions[0];

  const myPlayer = liveMode
    ? playerRole === "host"
      ? roomData?.host
      : roomData?.guest
    : null;
  const oppPlayer = liveMode
    ? playerRole === "host"
      ? roomData?.guest
      : roomData?.host
    : null;

  const displayOpponentName = liveMode
    ? oppPlayer?.name || "বন্ধুর অপেক্ষায়..."
    : opponentName;

  const liveOpponentScore = liveMode ? oppPlayer?.score || 0 : botScore;
  const isWaitingForGuest = liveMode && roomData?.status === "waiting" && !roomData?.guest;
  const isWaitingForOpponentFinish =
    liveMode && myFinished && !isGameOver && !(oppPlayer?.finished);

  // Subscribe to Firestore live room
  useEffect(() => {
    if (!liveMode || !roomCode) return undefined;

    const unsub = duelService.subscribeRoom(
      roomCode,
      (data) => {
        if (!data) {
          setRoomError("রুমটি আর সক্রিয় নেই।");
          return;
        }
        setRoomData(data);
        setRoomError("");
      },
      (err) => {
        console.error("Live duel sync error:", err);
        setRoomError("লাইভ কানেকশনে সমস্যা হয়েছে। ইন্টারনেট চেক করুন।");
      }
    );

    return () => {
      if (typeof unsub === "function") unsub();
    };
  }, [liveMode, roomCode]);

  // Auto-finish when BOTH players complete in live mode
  useEffect(() => {
    if (!liveMode || !myFinished || isGameOver) return;
    if (oppPlayer?.finished || roomData?.status === "finished") {
      const finalMe = Math.max(userScore, myPlayer?.score || 0);
      const finalOpp = oppPlayer?.score || 0;
      duelService.markRoomFinished(roomCode);
      finalizeMatch(finalMe, finalOpp);
    }
  }, [liveMode, myFinished, isGameOver, oppPlayer?.finished, oppPlayer?.score, roomData?.status]);

  // Track elapsed wait time after finishing so user can force-finish if opponent disconnects
  useEffect(() => {
    if (!isWaitingForOpponentFinish) {
      setWaitElapsed(0);
      return undefined;
    }
    const iv = setInterval(() => setWaitElapsed((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [isWaitingForOpponentFinish]);

  // Round Timer
  useEffect(() => {
    if (isWaitingForGuest || showRoundResult || myFinished || isGameOver || !currentQ) {
      return undefined;
    }

    if (timeLeft <= 0) {
      handleAnswerSubmit(-1);
      return undefined;
    }

    if (timeLeft <= 3 && timeLeft > 0) {
      soundService.playTimerTick();
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isWaitingForGuest, showRoundResult, myFinished, isGameOver, currentQ]);

  // Cleanup pending round transition timeout on unmount
  useEffect(() => {
    return () => {
      if (roundTimerTimeoutRef.current) clearTimeout(roundTimerTimeoutRef.current);
    };
  }, []);

  const handleAnswerSubmit = (chosenIdx) => {
    if (showRoundResult || myFinished || isGameOver || !currentQ) return;

    setSelectedOption(chosenIdx);
    setShowRoundResult(true);

    const isUserCorrect = chosenIdx === currentQ.answerIndex;
    let earnedUser = 0;
    if (isUserCorrect) {
      soundService.playCorrect();
      earnedUser = 10 + Math.max(0, timeLeft * 2);
    } else {
      soundService.playIncorrect();
    }

    const newUserScore = userScore + earnedUser;
    setUserScore(newUserScore);

    let newBotScore = botScore;
    if (!liveMode) {
      const isBotCorrect = Math.random() < 0.7;
      if (isBotCorrect) {
        newBotScore += 10 + Math.floor(Math.random() * 14);
        setBotScore(newBotScore);
      }
    }

    const isLastRound = currentIdx + 1 >= activeQuestions.length;

    // Sync immediately to Firestore in Live Mode
    if (liveMode && roomCode) {
      duelService
        .updatePlayerProgress({
          roomCode,
          role: playerRole,
          score: newUserScore,
          nextIdx: isLastRound ? activeQuestions.length : currentIdx + 1,
          finished: isLastRound,
        })
        .catch((err) => console.error("Failed to sync duel progress:", err));
    }

    roundTimerTimeoutRef.current = setTimeout(() => {
      if (!isLastRound) {
        setCurrentIdx((prev) => prev + 1);
        setTimeLeft(ROUND_SECONDS);
        setSelectedOption(null);
        setShowRoundResult(false);
      } else {
        setMyFinished(true);
        if (!liveMode) {
          finalizeMatch(newUserScore, newBotScore);
        } else if (oppPlayer?.finished) {
          duelService.markRoomFinished(roomCode);
          finalizeMatch(newUserScore, oppPlayer?.score || 0);
        }
      }
    }, 1500);
  };

  const finalizeMatch = async (finalUserScore, finalOpponentScore) => {
    setIsGameOver(true);
    const won = finalUserScore > finalOpponentScore;
    const draw = finalUserScore === finalOpponentScore;

    if (won || draw) {
      soundService.playLevelUp();
      confetti({
        particleCount: won ? 80 : 40,
        spread: 80,
        origin: { y: 0.6 },
      });
    } else {
      soundService.playIncorrect();
    }

    const xpGained = won ? 100 : draw ? 60 : 30;
    if (!xpSyncedRef.current && syncUserProfile) {
      xpSyncedRef.current = true;
      const currentXP = (profile?.gamification?.currentXP || 120) + xpGained;
      const totalSolvedMCQ = (profile?.stats?.totalSolvedMCQ || 0) + activeQuestions.length;
      const battlesPlayed = (profile?.stats?.battlesPlayed || 0) + 1;
      const battlesWon = (profile?.stats?.battlesWon || 0) + (won ? 1 : 0);
      await syncUserProfile({
        gamification: { currentXP },
        stats: { totalSolvedMCQ, battlesPlayed, battlesWon },
      });
    }

    if (onDuelFinish) {
      onDuelFinish({ won, draw, finalUserScore, finalOpponentScore, xpGained });
    }
  };

  const handleCopyRoomCode = () => {
    soundService.playClick();
    navigator.clipboard.writeText(roomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const challengeLink = `${window.location.origin}/leaderboard?room=${roomCode}`;

  const handleCopyLink = () => {
    soundService.playClick();
    navigator.clipboard.writeText(challengeLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShareWhatsApp = () => {
    soundService.playClick();
    const shareText = `🧪 ChemChamp 1v1 লাইভ কুইজ ডুয়েল চ্যালেঞ্জ!\nরুম কোড: ${roomCode}\nআমি রুমে অপেক্ষা করছি—জয়েন করতে লিংকে ক্লিক করো:\n${challengeLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, "_blank");
  };

  const handleSwitchToBot = () => {
    soundService.playClick();
    setLiveMode(false);
    setTimeLeft(ROUND_SECONDS);
  };

  const userName = user?.displayName || profile?.displayName || "আপনি";
  const finalWon = userScore > liveOpponentScore;
  const finalDraw = userScore === liveOpponentScore;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-4 flex flex-col relative overflow-hidden">
        {/* Header with Close */}
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-800">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 border ${
                liveMode
                  ? "text-emerald-300 bg-emerald-500/10 border-emerald-500/25"
                  : "text-amber-400 bg-amber-500/10 border-amber-500/20"
              }`}
            >
              {liveMode ? <Radio className="w-3 h-3 animate-pulse" /> : <Swords className="w-3.5 h-3.5" />}
              {liveMode ? "লাইভ 1v1 ডুয়েল" : "1v1 স্পিড প্র্যাকটিস"}
            </span>
            {roomCode && liveMode && (
              <span className="text-[10px] font-mono font-bold text-teal-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                {roomCode}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white shrink-0"
            aria-label="বন্ধ করুন"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {roomError && (
          <div className="mb-3 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs text-center">
            {roomError}
          </div>
        )}

        {/* STATE 1: LIVE WAITING LOBBY */}
        {isWaitingForGuest ? (
          <div className="py-4 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center mx-auto relative">
              <Users className="w-7 h-7 text-teal-400" />
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-black text-white">বন্ধুর জয়েন করার অপেক্ষায়...</h3>
              <p className="text-xs text-slate-400">
                নিচের রুম কোড বা লিংক বন্ধুকে পাঠান। বন্ধু জয়েন করলেই দুজনের ম্যাচ একসাথে লাইভ শুরু হবে!
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0 p-3 bg-slate-950 rounded-xl border border-teal-500/30 text-center font-mono font-black text-lg tracking-wider text-teal-300">
                {roomCode}
              </div>
              <button
                type="button"
                onClick={handleCopyRoomCode}
                className="px-3.5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs rounded-xl border border-slate-700 flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCode ? "কপি!" : "কোড"}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>WhatsApp শেয়ার</span>
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-teal-500 hover:text-slate-950 text-teal-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all border border-slate-700"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Share2 className="w-3.5 h-3.5 shrink-0" />}
                <span>{copiedLink ? "লিংক কপি!" : "চ্যালেঞ্জ লিংক"}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-400" />
                লাইভ সিঙ্ক চালু আছে
              </span>
              <button
                type="button"
                onClick={handleSwitchToBot}
                className="text-amber-400 hover:text-amber-300 font-bold underline underline-offset-2"
              >
                অপেক্ষা না করে বটের সাথে খেলুন
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Live Scoreboard */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-center min-w-0">
                <span className="text-[10px] text-emerald-400 font-bold block truncate">{userName}</span>
                <span className="text-lg sm:text-xl font-black text-white font-mono">{userScore} pts</span>
              </div>

              <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30 text-center min-w-0">
                <span className="text-[10px] text-rose-400 font-bold block truncate">
                  {displayOpponentName}
                </span>
                <span className="text-lg sm:text-xl font-black text-white font-mono">
                  {liveOpponentScore} pts
                </span>
                {liveMode && oppPlayer && (
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    {oppPlayer.finished
                      ? "✓ সম্পন্ন"
                      : `রাউন্ড ${Math.min((oppPlayer.currentIdx || 0) + 1, activeQuestions.length)}/${activeQuestions.length}`}
                  </span>
                )}
              </div>
            </div>

            {/* STATE 2: WAITING FOR OPPONENT TO FINISH */}
            {isWaitingForOpponentFinish ? (
              <div className="py-6 text-center space-y-3">
                <Loader2 className="w-10 h-10 text-teal-400 animate-spin mx-auto" />
                <h3 className="text-sm sm:text-base font-black text-white">
                  আপনার সব প্রশ্ন শেষ!
                </h3>
                <p className="text-xs text-slate-400">
                  <strong>{displayOpponentName}</strong> এখনও খেলছে ({Math.min((oppPlayer?.currentIdx || 0) + 1, activeQuestions.length)}/{activeQuestions.length})... শেষ হলেই চূড়ান্ত ফলাফল দেখাবে।
                </p>
                {waitElapsed >= 12 && (
                  <button
                    type="button"
                    onClick={() => {
                      duelService.markRoomFinished(roomCode);
                      finalizeMatch(userScore, liveOpponentScore);
                    }}
                    className="mt-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                  >
                    এখনই ফলাফল দেখুন
                  </button>
                )}
              </div>
            ) : !isGameOver && currentQ ? (
              /* STATE 3: ACTIVE QUESTION ROUND */
              <>
                <div className="mb-3">
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                    <span>
                      রাউন্ড {currentIdx + 1} / {activeQuestions.length}
                    </span>
                    <span
                      className={`font-bold flex items-center gap-1 ${
                        timeLeft <= 3 ? "text-rose-400 animate-pulse" : "text-amber-400"
                      }`}
                    >
                      <Timer className="w-3.5 h-3.5" /> {timeLeft}s
                    </span>
                  </div>
                  <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className={`h-full transition-all duration-1000 ${
                        timeLeft <= 3 ? "bg-rose-500" : "bg-gradient-to-r from-teal-400 to-amber-400"
                      }`}
                      style={{ width: `${(timeLeft / ROUND_SECONDS) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="min-h-[68px] flex items-center justify-center p-3 bg-slate-950/80 rounded-xl border border-slate-800 mb-3 text-center">
                  <h3 className="text-xs sm:text-sm font-bold text-white leading-relaxed">
                    <KaTeXMath text={currentQ.question} />
                  </h3>
                </div>

                <div className="space-y-2 mb-3">
                  {currentQ.options.map((opt, i) => {
                    const isSelected = selectedOption === i;
                    const isCorrect = i === currentQ.answerIndex;

                    let optClass = "bg-slate-950/70 border-slate-800 text-slate-200 hover:border-slate-700";
                    if (showRoundResult) {
                      if (isCorrect) {
                        optClass = "bg-emerald-950/80 border-emerald-500 text-emerald-300 font-bold";
                      } else if (isSelected && !isCorrect) {
                        optClass = "bg-rose-950/80 border-rose-500 text-rose-300";
                      } else {
                        optClass = "opacity-40 border-slate-900";
                      }
                    }

                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={showRoundResult}
                        onClick={() => handleAnswerSubmit(i)}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all flex items-center justify-between active:scale-98 ${optClass}`}
                      >
                        <span>
                          <KaTeXMath text={opt} />
                        </span>
                        {showRoundResult && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 ml-1" />
                        )}
                        {showRoundResult && isSelected && !isCorrect && (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0 ml-1" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {showRoundResult && currentQ.hint && (
                  <div className="text-[11px] text-center text-slate-400 bg-slate-950/60 p-2 rounded-lg border border-slate-800/70">
                    <KaTeXMath text={currentQ.hint} />
                  </div>
                )}
              </>
            ) : (
              /* STATE 4: GAME OVER */
              <div className="py-4 text-center space-y-3">
                {finalWon ? (
                  <div className="space-y-2">
                    <Trophy className="w-12 h-12 text-amber-400 mx-auto animate-bounce" />
                    <h3 className="text-base font-extrabold text-white">বিজয়ী! আপনি জিতেছেন! 🏆</h3>
                    <p className="text-xs text-emerald-400 font-semibold">+100 XP অর্জিত হয়েছে</p>
                  </div>
                ) : finalDraw ? (
                  <div className="space-y-2">
                    <Swords className="w-12 h-12 text-amber-400 mx-auto" />
                    <h3 className="text-base font-extrabold text-white">ম্যাচ ড্র হয়েছে! 🤝</h3>
                    <p className="text-xs text-amber-300 font-semibold">+60 XP অর্জিত হয়েছে</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Swords className="w-12 h-12 text-rose-400 mx-auto" />
                    <h3 className="text-base font-extrabold text-white">হাড্ডাহাড্ডি লড়াই!</h3>
                    <p className="text-xs text-slate-400">
                      {displayOpponentName} জয়ী হয়েছে। +30 XP অর্জিত।
                    </p>
                  </div>
                )}

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs flex justify-around">
                  <div>
                    <span className="text-[10px] text-slate-500 block">আপনার স্কোর</span>
                    <span className="font-bold text-white text-sm font-mono">{userScore} pts</span>
                  </div>
                  <div className="border-r border-slate-800" />
                  <div>
                    <span className="text-[10px] text-slate-500 block">{displayOpponentName}</span>
                    <span className="font-bold text-slate-300 text-sm font-mono">{liveOpponentScore} pts</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-xs rounded-xl transition-all shadow-md active:scale-95"
                >
                  ডুয়েল সমাপ্ত করুন
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
