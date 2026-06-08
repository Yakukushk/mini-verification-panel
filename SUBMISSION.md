## Krok 3 — co zrobiłem/am i dlaczego

Dodałem **formularz do ręcznego dodawania wiadomości** oraz **licznik statystyk** (oczekujące / zatwierdzone / odrzucone). Zanim zacząłem pisać kod, przeanalizowałem jak dane przepływają przez system: endpoint klasyfikuje wiadomość → wynik trafia do stanu React → operator podejmuje decyzję. Brakowało mi punktu wejścia do tego przepływu — stąd pomysł na formularz, który domknął pętlę. Licznik statystyk dodałem, bo operator potrzebuje szybkiego kontekstu ile pracy przed nim zostało bez scrollowania przez całą listę.

## AI — jak używałem/am narzędzi

- Narzędzia: Cursor (agent mode) jako punkt startowy do scaffoldingu
- Prompt który zadziałał najlepiej: `"Napisz szkielet POST /api/classify z walidacją wejścia i wywołaniem openai.chat.completions.create — bez implementacji promptu, tylko struktura i typy"` — celowo nie prosiłem o gotowy prompt dla OpenAI, bo chciałem samemu dobrać kategorie, zasady priorytetu i ton odpowiedzi
- Gdzie AI się pomylił/a i co poprawiłem/am ręcznie: AI wygenerował prosty `if (!body.message)` bez obsługi pustego stringa po `.trim()`, więc użytkownik mógł wysłać samą spację i endpoint przepuszczał request. Poprawiłem walidację na `!body.message?.trim()`. Dodatkowo w logice edycji przyciski "Zapisz" i "Zapisz i zatwierdź" początkowo wywoływały `handleAction` przed faktyczną aktualizacją draftu — przestawiłem kolejność operacji żeby stan był spójny
- Szacowany udział AI w kodzie: 45% wygenerowane (boilerplate, typy, struktura komponentów), 55% napisane lub znacząco przerobione ręcznie (prompt systemowy, logika edycji, walidacja, przepływ formularza)
