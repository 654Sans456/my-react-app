
import React, { useState, useEffect, useCallback, useRef } from 'react';
import './App.css';

const Minesweeper = () => {
    // Настройки игры
    const [settings, setSettings] = useState({
        rows: 16,
        cols: 16,
        mines: 40,
        negativeMines: 0,
        enableNegativeMines: false
    });

    // Состояние игры
    const [board, setBoard] = useState([]);
    const [gameState, setGameState] = useState({
        status: 'ready',
        flags: 40,
        negativeFlags: 0,
        time: 0,
        gameActive: true
    });

    const [showSettings, setShowSettings] = useState(false);

    const gameDataRef = useRef({
        mines: [],
        negativeMines: [],
        firstClick: true,
        revealedCount: 0,
        flaggedCount: 0,
        negativeFlaggedCount: 0
    });

    const timerRef = useRef(null);

    useEffect(() => {
        const savedSettings = localStorage.getItem('minesweeperSettings');
        if (savedSettings) {
            const loadedSettings = JSON.parse(savedSettings);
            setSettings(loadedSettings);
            setGameState(prev => ({
                ...prev,
                flags: loadedSettings.mines,
                negativeFlags: loadedSettings.negativeMines || 0
            }));
        }
    }, []);

    const initGame = useCallback(() => {
        const { rows, cols, mines, negativeMines } = settings;

        setGameState({
            status: 'ready',
            flags: mines,
            negativeFlags: negativeMines,
            time: 0,
            gameActive: true
        });

        gameDataRef.current = {
            mines: [],
            negativeMines: [],
            firstClick: true,
            revealedCount: 0,
            flaggedCount: 0,
            negativeFlaggedCount: 0
        };

        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }

        const newBoard = Array(rows).fill().map(() =>
            Array(cols).fill().map(() => ({
                value: 0,
                isRevealed: false,
                isFlagged: false,
                isNegativeFlagged: false
            }))
        );

        setBoard(newBoard);
    }, [settings]);

    const startTimer = useCallback(() => {
        let seconds = 0;
        timerRef.current = setInterval(() => {
            seconds++;
            setGameState(prev => ({ ...prev, time: seconds }));
        }, 1000);
    }, []);

    const generateSafeBoard = useCallback((safeRow, safeCol) => {
        const { rows, cols, mines, negativeMines, enableNegativeMines } = settings;

        const newBoard = Array(rows).fill().map(() =>
            Array(cols).fill().map(() => ({
                value: 0,
                isRevealed: false,
                isFlagged: false,
                isNegativeFlagged: false
            }))
        );

        const safeZone = [];
        for (let r = Math.max(0, safeRow - 1); r <= Math.min(rows - 1, safeRow + 1); r++) {
            for (let c = Math.max(0, safeCol - 1); c <= Math.min(cols - 1, safeCol + 1); c++) {
                safeZone.push({ row: r, col: c });
            }
        }

        const minesList = [];
        const negativeMinesList = [];
        let minesPlaced = 0;
        let negativeMinesPlaced = 0;

        while (minesPlaced < mines) {
            const row = Math.floor(Math.random() * rows);
            const col = Math.floor(Math.random() * cols);

            const isInSafeZone = safeZone.some(zone => zone.row === row && zone.col === col);

            if (!isInSafeZone && newBoard[row][col].value !== 'X' && newBoard[row][col].value !== 'NX') {
                newBoard[row][col].value = 'X';
                minesList.push({ row, col });
                minesPlaced++;

                for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
                    for (let c = Math.max(0, col - 1); c <= Math.min(cols - 1, col + 1); c++) {
                        if (!(r === row && c === col) && newBoard[r][c].value !== 'X' && newBoard[r][c].value !== 'NX') {
                            if (typeof newBoard[r][c].value === 'number') {
                                newBoard[r][c].value++;
                            }
                        }
                    }
                }
            }
        }

        if (enableNegativeMines) {
            while (negativeMinesPlaced < negativeMines) {
                const row = Math.floor(Math.random() * rows);
                const col = Math.floor(Math.random() * cols);

                const isInSafeZone = safeZone.some(zone => zone.row === row && zone.col === col);

                if (!isInSafeZone && newBoard[row][col].value !== 'X' && newBoard[row][col].value !== 'NX') {
                    newBoard[row][col].value = 'NX';
                    negativeMinesList.push({ row, col });
                    negativeMinesPlaced++;

                    for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
                        for (let c = Math.max(0, col - 1); c <= Math.min(cols - 1, col + 1); c++) {
                            if (!(r === row && c === col) && newBoard[r][c].value !== 'X' && newBoard[r][c].value !== 'NX') {
                                if (typeof newBoard[r][c].value === 'number') {
                                    newBoard[r][c].value--;
                                }
                            }
                        }
                    }
                }
            }
        }

        for (const zone of safeZone) {
            if (newBoard[zone.row][zone.col].value !== 'X' && newBoard[zone.row][zone.col].value !== 'NX') {
                let mineCount = 0;
                let negativeMineCount = 0;

                for (let r = Math.max(0, zone.row - 1); r <= Math.min(rows - 1, zone.row + 1); r++) {
                    for (let c = Math.max(0, zone.col - 1); c <= Math.min(cols - 1, zone.col + 1); c++) {
                        if (newBoard[r][c].value === 'X') {
                            mineCount++;
                        } else if (newBoard[r][c].value === 'NX') {
                            negativeMineCount++;
                        }
                    }
                }

                newBoard[zone.row][zone.col].value = mineCount - negativeMineCount;
            }
        }

        setBoard(newBoard);
        gameDataRef.current.mines = minesList;
        gameDataRef.current.negativeMines = negativeMinesList;
        return newBoard;
    }, [settings]);

    const hasAdjacentMines = useCallback((row, col, currentBoard) => {
        const { rows, cols } = settings;
        for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
            for (let c = Math.max(0, col - 1); c <= Math.min(cols - 1, col + 1); c++) {
                if (r === row && c === col) continue;
                if (currentBoard[r][c].value === 'X' || currentBoard[r][c].value === 'NX') {
                    return true;
                }
            }
        }
        return false;
    }, [settings]);

    const revealEmptyCells = useCallback((row, col, currentBoard) => {
        const { rows, cols } = settings;
        const stack = [{ row, col }];
        const visited = new Set();

        while (stack.length > 0) {
            const { row: r, col: c } = stack.pop();
            const key = `${r},${c}`;

            if (visited.has(key)) continue;
            visited.add(key);

            if (r < 0 || r >= rows || c < 0 || c >= cols ||
                currentBoard[r][c].isRevealed ||
                currentBoard[r][c].isFlagged ||
                currentBoard[r][c].isNegativeFlagged) {
                continue;
            }

            currentBoard[r][c].isRevealed = true;
            gameDataRef.current.revealedCount++;

            if (!hasAdjacentMines(r, c, currentBoard)) {
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        if (dr === 0 && dc === 0) continue;
                        const newRow = r + dr;
                        const newCol = c + dc;
                        if (newRow >= 0 && newRow < rows && newCol >= 0 && newCol < cols) {
                            stack.push({ row: newRow, col: newCol });
                        }
                    }
                }
            }
        }

        return currentBoard;
    }, [settings, hasAdjacentMines]);

    const revealAllMines = useCallback((currentBoard) => {
        const newBoard = JSON.parse(JSON.stringify(currentBoard));

        gameDataRef.current.mines.forEach(mine => {
            if (!newBoard[mine.row][mine.col].isFlagged && !newBoard[mine.row][mine.col].isNegativeFlagged) {
                newBoard[mine.row][mine.col].isRevealed = true;
            }
        });

        gameDataRef.current.negativeMines.forEach(mine => {
            if (!newBoard[mine.row][mine.col].isFlagged && !newBoard[mine.row][mine.col].isNegativeFlagged) {
                newBoard[mine.row][mine.col].isRevealed = true;
            }
        });

        setBoard(newBoard);
    }, []);

    const checkWin = useCallback((currentBoard) => {
        const { rows, cols, mines, negativeMines } = settings;
        const totalMines = mines + negativeMines;
        const totalCells = rows * cols;

        let revealedSafeCells = 0;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (currentBoard[r][c].isRevealed &&
                    currentBoard[r][c].value !== 'X' &&
                    currentBoard[r][c].value !== 'NX') {
                    revealedSafeCells++;
                }
            }
        }

        if (revealedSafeCells === totalCells - totalMines) {
            setGameState(prev => ({
                ...prev,
                status: 'win',
                gameActive: false
            }));

            if (timerRef.current) {
                clearInterval(timerRef.current);
            }

            const newBoard = JSON.parse(JSON.stringify(currentBoard));

            gameDataRef.current.mines.forEach(mine => {
                if (!newBoard[mine.row][mine.col].isFlagged && !newBoard[mine.row][mine.col].isNegativeFlagged) {
                    newBoard[mine.row][mine.col].isFlagged = true;
                }
            });

            gameDataRef.current.negativeMines.forEach(mine => {
                if (!newBoard[mine.row][mine.col].isFlagged && !newBoard[mine.row][mine.col].isNegativeFlagged) {
                    newBoard[mine.row][mine.col].isNegativeFlagged = true;
                }
            });

            setBoard(newBoard);
            return true;
        }
        return false;
    }, [settings]);

    const revealCell = useCallback((row, col) => {
        if (!gameState.gameActive || board[row][col].isFlagged || board[row][col].isNegativeFlagged || board[row][col].isRevealed) {
            return;
        }

        let newBoard = JSON.parse(JSON.stringify(board));

        if (gameDataRef.current.firstClick) {
            newBoard = generateSafeBoard(row, col);
            startTimer();
            gameDataRef.current.firstClick = false;
            setGameState(prev => ({
                ...prev,
                gameActive: true,
                status: 'playing'
            }));
        }

        if (newBoard[row][col].value === 'X' || newBoard[row][col].value === 'NX') {
            newBoard[row][col].isRevealed = true;
            setGameState(prev => ({
                ...prev,
                status: 'lose',
                gameActive: false
            }));

            if (timerRef.current) {
                clearInterval(timerRef.current);
            }

            setBoard(newBoard);
            revealAllMines(newBoard);
            return;
        }

        if (!hasAdjacentMines(row, col, newBoard)) {
            newBoard = revealEmptyCells(row, col, newBoard);
        } else {
            newBoard[row][col].isRevealed = true;
            gameDataRef.current.revealedCount++;
        }

        setBoard(newBoard);
        checkWin(newBoard);
    }, [board, gameState.gameActive, generateSafeBoard, startTimer, revealEmptyCells, revealAllMines, checkWin, hasAdjacentMines]);

    const openNeighborsIfFlagged = useCallback((row, col) => {
        const cellValue = board[row][col].value;
        if (typeof cellValue !== 'number') return;

        let flagCount = 0;
        let negativeFlagCount = 0;

        for (let r = Math.max(0, row - 1); r <= Math.min(settings.rows - 1, row + 1); r++) {
            for (let c = Math.max(0, col - 1); c <= Math.min(settings.cols - 1, col + 1); c++) {
                if (r === row && c === col) continue;
                if (board[r][c].isFlagged) flagCount++;
                if (board[r][c].isNegativeFlagged) negativeFlagCount++;
            }
        }

        const flagDifference = flagCount - negativeFlagCount;

        if (flagDifference === cellValue) {
            let newBoard = JSON.parse(JSON.stringify(board));
            let gameLost = false;

            for (let r = Math.max(0, row - 1); r <= Math.min(settings.rows - 1, row + 1); r++) {
                for (let c = Math.max(0, col - 1); c <= Math.min(settings.cols - 1, col + 1); c++) {
                    if (r === row && c === col) continue;
                    if (!newBoard[r][c].isFlagged && !newBoard[r][c].isNegativeFlagged && !newBoard[r][c].isRevealed) {
                        if (newBoard[r][c].value === 'X' || newBoard[r][c].value === 'NX') {
                            newBoard[r][c].isRevealed = true;
                            gameLost = true;
                        } else {
                            if (!hasAdjacentMines(r, c, newBoard)) {
                                newBoard = revealEmptyCells(r, c, newBoard);
                            } else {
                                newBoard[r][c].isRevealed = true;
                                gameDataRef.current.revealedCount++;
                            }
                        }
                    }
                }
            }

            setBoard(newBoard);

            if (gameLost) {
                setGameState(prev => ({
                    ...prev,
                    status: 'lose',
                    gameActive: false
                }));
                if (timerRef.current) clearInterval(timerRef.current);
                revealAllMines(newBoard);
            } else {
                checkWin(newBoard);
            }
        }
    }, [board, settings, revealEmptyCells, revealAllMines, checkWin, hasAdjacentMines]);

    const handleCellClick = (row, col) => {
        if (!gameState.gameActive || board[row][col].isFlagged || board[row][col].isNegativeFlagged || board[row][col].isRevealed) {
            return;
        }
        revealCell(row, col);
    };

    const handleCellRightClick = (e, row, col) => {
        e.preventDefault();
        if (!gameState.gameActive || board[row][col].isRevealed) {
            return;
        }

        const newBoard = JSON.parse(JSON.stringify(board));

        if (!settings.enableNegativeMines) {
            // Обычный режим - только обычные флаги
            if (newBoard[row][col].isFlagged) {
                newBoard[row][col].isFlagged = false;
                gameDataRef.current.flaggedCount--;
            } else {
                newBoard[row][col].isFlagged = true;
                gameDataRef.current.flaggedCount++;
            }
        } else {
            // Режим с негативными минами - полный цикл флагов
            if (!newBoard[row][col].isFlagged && !newBoard[row][col].isNegativeFlagged) {
                newBoard[row][col].isFlagged = true;
                gameDataRef.current.flaggedCount++;
            } else if (newBoard[row][col].isFlagged && !newBoard[row][col].isNegativeFlagged) {
                newBoard[row][col].isFlagged = false;
                newBoard[row][col].isNegativeFlagged = true;
                gameDataRef.current.flaggedCount--;
                gameDataRef.current.negativeFlaggedCount++;
            } else if (!newBoard[row][col].isFlagged && newBoard[row][col].isNegativeFlagged) {
                newBoard[row][col].isNegativeFlagged = false;
                gameDataRef.current.negativeFlaggedCount--;
            }
        }

        setBoard(newBoard);
        setGameState(prev => ({
            ...prev,
            flags: settings.mines - gameDataRef.current.flaggedCount,
            negativeFlags: settings.enableNegativeMines 
                ? settings.negativeMines - gameDataRef.current.negativeFlaggedCount 
                : 0
        }));
    };

    const handleCellDoubleClick = (row, col) => {
        if (!gameState.gameActive || !board[row][col].isRevealed || board[row][col].isFlagged || board[row][col].isNegativeFlagged) {
            return;
        }

        if (typeof board[row][col].value === 'number') {
            openNeighborsIfFlagged(row, col);
        }
    };

    const applySettings = (newSettings) => {
        setSettings(newSettings);
        setGameState(prev => ({
            ...prev,
            flags: newSettings.mines,
            negativeFlags: newSettings.negativeMines || 0
        }));
        localStorage.setItem('minesweeperSettings', JSON.stringify(newSettings));
        setShowSettings(false);
    };

    useEffect(() => {
        initGame();
    }, [initGame]);

    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
        };
    }, []);

    // getCellClass теперь принимает координаты, чтобы решить показывать ли "zero"
    const getCellClass = (cell, row, col) => {
        let className = 'cell';
        const showZero = cell.isRevealed && cell.value === 0 && hasAdjacentMines(row, col, board);

        if (cell.isRevealed) {
            className += ' revealed';
            if (cell.value === 'X') {
                className += ' mine';
            } else if (cell.value === 'NX') {
                className += ' negative-mine';
            } else if (typeof cell.value === 'number' && cell.value > 0) {
                const numberClasses = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
                className += ' ' + numberClasses[cell.value - 1];
            } else if (typeof cell.value === 'number' && cell.value < 0) {
                const negativeNumberClasses = ['negative-one', 'negative-two', 'negative-three', 'negative-four', 'negative-five', 'negative-six', 'negative-seven', 'negative-eight'];
                className += ' ' + negativeNumberClasses[Math.abs(cell.value) - 1];
            } else if (showZero) {
                className += ' zero';
            }
        } else {
            className += ' hidden';
            if (cell.isFlagged) {
                className += ' flag';
            } else if (cell.isNegativeFlagged) {
                className += ' negative-flag';
            }
        }
        return className;
    };

    return (
        <div className="minesweeper">
            <div className="container">
                <h1>Игра Сапёр</h1>

                <div className="controls">
                    <div className="buttons">
                        <button onClick={initGame}>Новая игра</button>
                        <button onClick={() => setShowSettings(true)}>Настройки</button>
                    </div>
                    <div className="info-panel">
                        <span>Флаги: <span id="flags-count">{gameState.flags}</span></span>
                        {settings.enableNegativeMines && (
                            <span>Негативные: <span id="negative-flags-count">{gameState.negativeFlags}</span></span>
                        )}
                        <span>Время: <span id="game-time">{gameState.time}</span> сек</span>
                        <span id="game-status">
                            {gameState.status === 'ready' && 'Готов к игре'}
                            {gameState.status === 'playing' && 'Игра идет...'}
                            {gameState.status === 'win' && 'Поздравляем! Вы победили!'}
                            {gameState.status === 'lose' && 'Игра окончена! Вы проиграли!'}
                        </span>
                    </div>
                </div>

                <div
                    className="game-board"
                    style={{
                        gridTemplateColumns: `repeat(${settings.cols}, 30px)`
                    }}
                >
                    {board.map((row, rowIndex) =>
                        row.map((cell, colIndex) => {
                            const className = getCellClass(cell, rowIndex, colIndex);
                            const showZero = cell.isRevealed && cell.value === 0 && hasAdjacentMines(rowIndex, colIndex, board);
                            return (
                                <div
                                    key={`${rowIndex}-${colIndex}`}
                                    className={className}
                                    onClick={() => handleCellClick(rowIndex, colIndex)}
                                    onContextMenu={(e) => handleCellRightClick(e, rowIndex, colIndex)}
                                    onDoubleClick={() => handleCellDoubleClick(rowIndex, colIndex)}
                                >
                                    <div className="cell-inner">
                                        <div className="cell-content"></div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {showSettings && (
                <SettingsModal
                    settings={settings}
                    onApply={applySettings}
                    onClose={() => setShowSettings(false)}
                />
            )}
        </div>
    );
};

const SettingsModal = ({ settings, onApply, onClose }) => {
    const [localSettings, setLocalSettings] = useState(settings);

    const calculateDifficulty = (width, height, mines, negativeMines) => {
        const totalCells = width * height;
        const totalMines = mines + negativeMines;
        const minePercentage = (totalMines / totalCells) * 100;

        if (minePercentage < 10) return "Супер легко";
        if (minePercentage < 15) return "Легко";
        if (minePercentage < 20) return "Просто";
        if (minePercentage < 25) return "Нормально";
        if (minePercentage < 30) return "Сложно";
        if (minePercentage < 35) return "Тяжело";
        return "Невозможно";
    };

    const updateMinesMaxValue = () => {
        const maxMines = localSettings.cols * localSettings.rows - 1;
        const maxTotalMines = localSettings.cols * localSettings.rows - 1;

        if (localSettings.mines > maxMines) {
            setLocalSettings(prev => ({ ...prev, mines: maxMines }));
        }

        if (localSettings.negativeMines > maxMines) {
            setLocalSettings(prev => ({ ...prev, negativeMines: maxMines }));
        }

        if (localSettings.mines + localSettings.negativeMines > maxTotalMines) {
            const availableForNegative = maxTotalMines - localSettings.mines;
            if (availableForNegative >= 0) {
                setLocalSettings(prev => ({ ...prev, negativeMines: availableForNegative }));
            } else {
                setLocalSettings(prev => ({
                    ...prev,
                    mines: maxTotalMines,
                    negativeMines: 0
                }));
            }
        }
    };

    const updateDifficultyText = () => {
        const difficulty = calculateDifficulty(
            localSettings.cols,
            localSettings.rows,
            localSettings.mines,
            localSettings.negativeMines
        );
        return difficulty;
    };

    const handleApply = () => {
        const maxCells = localSettings.cols * localSettings.rows - 1;
        const validatedSettings = {
            cols: Math.max(5, Math.min(30, localSettings.cols)),
            rows: Math.max(5, Math.min(30, localSettings.rows)),
            mines: Math.max(0, Math.min(maxCells, localSettings.mines)),
            negativeMines: Math.max(0, Math.min(
                maxCells - localSettings.mines,
                localSettings.negativeMines
            )),
            enableNegativeMines: localSettings.enableNegativeMines
        };

        if (!validatedSettings.enableNegativeMines) {
            validatedSettings.negativeMines = 0;
        }

        onApply(validatedSettings);
    };

    useEffect(() => {
        updateMinesMaxValue();
    }, [localSettings]);

    const difficulty = updateDifficultyText();

    return (
        <div className="modal">
            <div className="modal-content">
                <span className="close" onClick={onClose}>&times;</span>
                <h2>Настройки игры</h2>

                <div className="settings-form">
                    <div className="form-group">
                        <label htmlFor="width-input">Ширина поля:</label>
                        <input
                            type="number"
                            id="width-input"
                            min="5"
                            max="30"
                            value={localSettings.cols}
                            onChange={(e) => setLocalSettings(prev => ({
                                ...prev,
                                cols: parseInt(e.target.value) || 16
                            }))}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="height-input">Высота поля:</label>
                        <input
                            type="number"
                            id="height-input"
                            min="5"
                            max="30"
                            value={localSettings.rows}
                            onChange={(e) => setLocalSettings(prev => ({
                                ...prev,
                                rows: parseInt(e.target.value) || 16
                            }))}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="mines-input">Количество обычных мин:</label>
                        <input
                            type="number"
                            id="mines-input"
                            min="0"
                            max={localSettings.cols * localSettings.rows - 1}
                            value={localSettings.mines}
                            onChange={(e) => setLocalSettings(prev => ({
                                ...prev,
                                mines: parseInt(e.target.value) || 0
                            }))}
                        />
                    </div>

                    <div className="form-group">
                        <label>
                            <input
                                type="checkbox"
                                checked={localSettings.enableNegativeMines}
                                onChange={(e) => setLocalSettings(prev => ({
                                    ...prev,
                                    enableNegativeMines: e.target.checked
                                }))}
                            />
                            Включить негативные мины
                        </label>
                    </div>

                    {localSettings.enableNegativeMines && (
                        <div className="form-group">
                            <label htmlFor="negative-mines-input">Количество негативных мин:</label>
                            <input
                                type="number"
                                id="negative-mines-input"
                                min="0"
                                max={localSettings.cols * localSettings.rows - 1 - localSettings.mines}
                                value={localSettings.negativeMines}
                                onChange={(e) => setLocalSettings(prev => ({
                                    ...prev,
                                    negativeMines: parseInt(e.target.value) || 0
                                }))}
                            />
                        </div>
                    )}

                    <div className="difficulty-info">
                        <span>Сложность: </span>
                        <span id="difficulty-text">{difficulty}</span>
                    </div>

                    <button id="apply-settings" onClick={handleApply}>Применить настройки</button>
                </div>
            </div>
        </div>
    );
};

export default Minesweeper;
