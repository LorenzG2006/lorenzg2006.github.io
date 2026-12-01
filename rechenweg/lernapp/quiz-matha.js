/* Feste Quizfragen MathA (104.631). Format: "## kapitel-id", "? Frage", "+ richtig", "- falsch", "> Begründung". Formeln in $…$. */
(function () {
  const RAW = String.raw`
## matha-1
? Was bedeutet $f(x) := x^2 + 1$?
+ $f(x)$ wird als $x^2 + 1$ definiert.
- Es wird behauptet, dass $f(x)$ gleich $x^2 + 1$ ist, und das muss bewiesen werden.
- $f(x)$ und $x^2 + 1$ sind ungefähr gleich.
- $x^2 + 1$ wird als $f(x)$ definiert, $f$ ist schon bekannt.
> Beim $:=$ steht das neu Definierte auf der Seite des Doppelpunkts. Eine Definition wird nicht bewiesen.
? Bei $A \Rightarrow B$: Was ist $A$ für $B$?
- notwendig
+ hinreichend
- äquivalent
- unabhängig
> $A$ reicht aus, damit $B$ gilt. Umgekehrt ist $B$ notwendig für $A$: Ohne $B$ kann $A$ nicht gelten.
? „Die Funktion $f$ hat eine Nullstelle.“ Was ist damit in der Mathematik gemeint?
- genau eine Nullstelle
- höchstens eine Nullstelle
+ mindestens eine Nullstelle
- keine Nullstelle außer $0$
> „Ein“ heißt meistens „mindestens ein“. Für „genau ein“ sagt man das ausdrücklich oder schreibt $\exists!$.
? Was ist $\sum_{k=1}^{n} \frac{1}{k(k+1)}$?
- $\frac{1}{n(n+1)}$
- $\frac{n}{2}$
- $1$
+ $1 - \frac{1}{n+1}$
> Teleskopsumme: $\frac{1}{k(k+1)} = \frac1k - \frac{1}{k+1}$, alle Zwischenglieder heben sich weg.
? Was ist der Wert eines leeren Produkts $\prod_{k=1}^{0} a_k$?
+ $1$
- $0$
- nicht definiert
- $a_0$
> Das leere Produkt ist $1$, die leere Summe $0$: die neutralen Elemente von Multiplikation und Addition.

## matha-2
? Wann ist $A \Rightarrow B$ falsch?
- wenn $A$ falsch ist
- wenn $B$ wahr ist
+ genau wenn $A$ wahr und $B$ falsch ist
- wenn $A$ und $B$ beide falsch sind
> Die Implikation ist nur in der Zeile W, F falsch. Aus Falschem folgt alles.
? Welche Formel ist die Negation von $A \Rightarrow B$?
- $\neg A \Rightarrow \neg B$
+ $A \wedge \neg B$
- $\neg A \wedge \neg B$
- $B \Rightarrow A$
> $A \Rightarrow B$ ist $\neg A \vee B$, De Morgan liefert $A \wedge \neg B$.
? „Ich gehe nur ins Kino, wenn es regnet.“ Mit $K$ = Kino, $R$ = Regen:
- $R \Rightarrow K$
- $K \Leftrightarrow R$
- $K \wedge R$
+ $K \Rightarrow R$
> „$A$ nur, wenn $B$“ heißt $A \Rightarrow B$: Regen ist notwendig fürs Kino.
? Welche Aussage ist äquivalent zu $\neg(P \vee Q)$?
+ $\neg P \wedge \neg Q$
- $\neg P \vee \neg Q$
- $P \wedge Q$
- $\neg P \Rightarrow Q$
> De Morgan: Die Negation eines Oder ist das Und der Negationen.
? Bekannt sind $A \Rightarrow B$ und $\neg B$. Was folgt?
- $A$
- $B$
+ $\neg A$
- nichts
> Modus Tollens bzw. Kontraposition: $\neg B \Rightarrow \neg A$.

## matha-3
? Wie formalisiert man „Alle Elemente von $M$ haben die Eigenschaft $E$“ richtig?
+ $\forall x\ (x \in M \Rightarrow E(x))$
- $\forall x\ (x \in M \wedge E(x))$
- $\exists x\ (x \in M \Rightarrow E(x))$
- $\exists x\ (x \in M \wedge E(x))$
> Beim Allquantor hängt man die Einschränkung mit $\Rightarrow$ an. Mit $\wedge$ würde behauptet, dass alle Objekte in $M$ liegen.
? Was ist die Negation von $\forall n\ \exists k\ n = 3k$?
- $\forall n\ \forall k\ n \ne 3k$
- $\exists n\ \exists k\ n \ne 3k$
+ $\exists n\ \forall k\ n \ne 3k$
- $\forall n\ \exists k\ n \ne 3k$
> Jeder Quantor dreht sich um, innen wird negiert: Es gibt eine Zahl, die nicht durch $3$ teilbar ist.
? Welche Definition einer Funktion $\mathbb R \to \mathbb Z$ ist wohldefiniert?
- $g(x) := \max\{k \in \mathbb Z : k \ge x\}$
+ $g(x) := \min\{k \in \mathbb Z : k \ge x\}$
- $g(x) := \min\{k \in \mathbb Z : k \le x\}$
- $g(x) := $ die Zahl $k$ mit $k^2 = x$
> Die Menge $\{k : k \ge x\}$ ist nichtleer und nach unten beschränkt, hat also ein Minimum (Aufrunden). Die anderen Mengen sind unbeschränkt bzw. $k^2 = x$ hat meist keine oder zwei Lösungen.
? Warum ist $h(\frac pq) := p + q$ auf $\mathbb Q$ nicht wohldefiniert?
- weil $q = 0$ sein könnte
+ weil $\frac12 = \frac24$, aber $h$ einmal $3$ und einmal $6$ liefert
- weil $p + q$ keine rationale Zahl ist
- weil $h$ nicht injektiv ist
> Der Wert hängt von der gewählten Darstellung ab, nicht nur von der Zahl selbst.
? Welche Zahl ist quadratfrei?
- $12$
- $18$
+ $30$
- $50$
> $30 = 2 \cdot 3 \cdot 5$. Dagegen $4 \mid 12$, $9 \mid 18$, $25 \mid 50$.

## matha-4
? Was ist $[0, 3) \setminus (1, 5]$?
- $[0, 1)$
+ $[0, 1]$
- $(1, 3)$
- $[0, 5]$
> Aus $[0, 3)$ werden alle $x$ mit $1 < x \le 5$ entfernt. Die $1$ selbst bleibt drin.
? Welche Aussage ist wahr?
- $2 \in \{1, \{2\}\}$
- $\emptyset \in \{1, 2\}$
+ $\{2\} \in \{1, \{2\}\}$
- $\{1, 2\} \subseteq \{1, \{2\}\}$
> Die Elemente von $\{1, \{2\}\}$ sind $1$ und $\{2\}$. Die Zahl $2$ ist keines davon.
? Wie viele Elemente hat $\mathcal P(\{a, b, c\})$?
- $3$
- $6$
+ $8$
- $9$
> Jedes der drei Elemente ist drin oder nicht: $2^3 = 8$ Teilmengen, inklusive $\emptyset$ und der ganzen Menge.
? Für alle Mengen gilt $A \subseteq B$ genau dann, wenn …
+ $A \cap B = A$
- $A \cup B = A$
- $A \setminus B = B$
- $A \cap B = B$
> Ist $A \subseteq B$, so liegt jedes Element von $A$ auch in $A \cap B$. Umgekehrt folgt aus $A \cap B = A$ sofort $A \subseteq B$.

## matha-5
? Welche der Funktionen mit Vorschrift $x \mapsto x^2$ ist bijektiv?
- $\mathbb R \to \mathbb R$
- $\mathbb R \to [0, \infty)$
- $[0, \infty) \to \mathbb R$
+ $[0, \infty) \to [0, \infty)$
> Nur mit eingeschränkter Definitions- und Zielmenge ist sie injektiv und surjektiv. Die Umkehrfunktion ist $\sqrt y$.
? Was bedeutet „$f$ injektiv“?
- $x = x' \Rightarrow f(x) = f(x')$
+ $f(x) = f(x') \Rightarrow x = x'$
- jedes $y$ hat ein Urbild
- $f$ ist streng monoton
> Die Richtung $x = x' \Rightarrow f(x) = f(x')$ gilt für jede Funktion. Streng monoton ist hinreichend, aber nicht nötig.
? $f: \mathbb R \to \mathbb R$, $f(x) = x^2$. Was ist $f^{-1}(\{-1\})$?
- $\{1\}$
- $\{-1, 1\}$
- nicht definiert, weil $f$ nicht bijektiv ist
+ $\emptyset$
> Das Urbild ist für jede Funktion definiert. Keine reelle Zahl hat Quadrat $-1$.
? Ist $f(x) = x^3 - x$ auf $\mathbb R$ injektiv?
- ja, weil $x^3$ streng wächst
+ nein, weil $f(-1) = f(0) = f(1)$
- ja, weil $f$ surjektiv ist
- nein, weil $f$ nicht stetig ist
> Drei verschiedene Argumente haben den Wert $0$.
? Was ist die Umkehrfunktion von $f(x) = 3x - 7$?
+ $\frac{y + 7}{3}$
- $\frac{y - 7}{3}$
- $3y + 7$
- $\frac{1}{3x - 7}$
> Auflösen von $y = 3x - 7$ nach $x$. Die Umkehrfunktion ist nicht der Kehrwert.

## matha-6
? Welche Umformung ist im Allgemeinen keine Äquivalenzumformung?
- auf beiden Seiten $5$ addieren
- beide Seiten mit $2$ multiplizieren
+ beide Seiten quadrieren
- $e^x$ auf beide Seiten anwenden
> Quadrieren kann Lösungen dazubringen, z. B. wird aus $x = -1$ die Gleichung $x^2 = 1$ mit zwei Lösungen.
? Was ist die Lösungsmenge von $\sqrt{x + 7} = x + 1$?
- $\{-3, 2\}$
+ $\{2\}$
- $\{-3\}$
- $\emptyset$
> Quadrieren gibt $x^2 + x - 6 = 0$, also $-3$ oder $2$. Die Probe verwirft $-3$, weil $\sqrt 4 = 2 \ne -2$.
? Welche Lösungen hat $x^3 = 4x$?
- $\{-2, 2\}$
- $\{2\}$
+ $\{-2, 0, 2\}$
- $\{0, 4\}$
> $x(x-2)(x+2) = 0$. Wer durch $x$ dividiert, verliert $x = 0$.
? Im „Beweis“ von $1 = 2$ wird $(a+b)(a-b) = b(a-b)$ durch $a - b$ gekürzt. Was ist falsch?
- $a + b$ darf man nicht ausklammern
+ wegen $a = b$ ist $a - b = 0$
- man darf nur durch Zahlen kürzen
- $a^2 - b^2$ ist nicht $(a+b)(a-b)$
> Division durch $0$ ist keine erlaubte Umformung.

## matha-7
? Was ist die Lösungsmenge von $\lvert 2x - 3 \rvert \le 5$?
+ $[-1, 4]$
- $[-4, 1]$
- $(-1, 4)$
- $[1, 4]$
> $-5 \le 2x - 3 \le 5$, also $-2 \le 2x \le 8$, also $-1 \le x \le 4$.
? Was ist die Lösungsmenge von $\frac1x < 1$?
- $(1, \infty)$
- $(0, 1)$
+ $(-\infty, 0) \cup (1, \infty)$
- $\mathbb R \setminus \{0\}$
> Für $x < 0$ ist $\frac1x$ negativ, also kleiner $1$. Für $x > 0$ ist $\frac1x < 1 \Leftrightarrow x > 1$.
? Aus welcher Annahme folgt $a^2 < b^2$ sicher?
- $a < b$
+ $0 \le a < b$
- $a < b < 0$
- $a \ne b$
> Quadrieren erhält die Ordnung nur bei nichtnegativen Zahlen. Gegenbeispiel zu $a < b$: $-3 < 1$, aber $9 > 1$.
? Was besagt die Dreiecksungleichung?
- $\lvert x + y\rvert = \lvert x\rvert + \lvert y\rvert$
- $\lvert x + y\rvert \ge \lvert x\rvert + \lvert y\rvert$
+ $\lvert x + y\rvert \le \lvert x\rvert + \lvert y\rvert$
- $\lvert x y\rvert \le \lvert x\rvert + \lvert y\rvert$
> Gleichheit gilt nur, wenn $x$ und $y$ dasselbe Vorzeichen haben (oder eines $0$ ist).
? Was ist die Lösungsmenge von $\lvert x - 1\rvert + \lvert x + 2\rvert \le 5$?
- $[-2, 1]$
+ $[-3, 2]$
- $[-5, 5]$
- $\emptyset$
> Drei Fälle mit den Knickstellen $-2$ und $1$: $[-3, -2)$, $[-2, 1)$, $[1, 2]$.

## matha-8
? Welche Technik passt am besten für „Ist $n^2$ gerade, so ist $n$ gerade“?
- Induktion
+ Kontraposition
- Gegenbeispiel
- Existenzbeweis
> Aus „$n$ ungerade“ folgt mit $n = 2k + 1$ direkt, dass $n^2$ ungerade ist.
? Wie beginnt ein Widerspruchsbeweis von „$\sqrt 2$ ist irrational“?
- Angenommen, $\sqrt 2$ ist irrational.
+ Angenommen, $\sqrt 2 = \frac pq$ mit gekürztem Bruch.
- Sei $\sqrt 2 = 1{,}414$.
- Für alle $p, q$ gilt $p^2 \ne 2q^2$.
> Man nimmt das Gegenteil der Behauptung an und führt es zum Widerspruch.
? Wie widerlegt man „$n^2 + n + 41$ ist für alle $n \in \mathbb N$ prim“?
- Man zeigt, dass es für $n = 0, \dots, 39$ stimmt.
- Man braucht einen Induktionsbeweis.
+ Mit dem Gegenbeispiel $n = 40$: $1681 = 41^2$.
- Das geht nicht, die Aussage ist wahr.
> Ein einziges Gegenbeispiel widerlegt eine Allaussage.
? „Seien $m, n$ gerade, also $m = 2k$, $n = 2k$.“ Was ist das Problem?
+ Damit wird stillschweigend $m = n$ angenommen.
- Gerade Zahlen schreibt man als $2k + 1$.
- $k$ muss eine reelle Zahl sein.
- Es gibt kein Problem.
> Für jede Zahl braucht man einen eigenen Zeugen: $m = 2k$, $n = 2l$.
? Warum ist $n^3 - n$ für jedes $n \in \mathbb Z$ durch $6$ teilbar?
- weil $n^3$ durch $6$ teilbar ist
+ weil $(n-1)n(n+1)$ drei aufeinanderfolgende Zahlen enthält
- weil $6 = 3!$ ist
- nur für gerade $n$
> Unter drei aufeinanderfolgenden Zahlen ist eine durch $2$ und eine durch $3$ teilbar.

## matha-9
? Was ist im Induktionsschritt zu zeigen?
- $A(n+1) \Rightarrow A(n)$
+ $A(n) \Rightarrow A(n+1)$ für beliebiges $n \ge n_0$
- $A(n_0)$
- $A(n)$ für ein konkretes $n$
> Aus der Aussage für $n$ folgt die für $n+1$. Der Induktionsanfang ist ein eigener Schritt.
? Was fehlt im „Beweis“ von $n = n + 1$, dessen Schritt korrekt ist?
- die Induktionsvoraussetzung
+ der Induktionsanfang
- eine starke Induktion
- nichts, die Aussage ist bewiesen
> Der Schritt allein reicht nicht. Ein Anfang $0 = 1$ ist falsch, darum ist auch nichts bewiesen.
? Wo braucht der Beweis der Bernoulli-Ungleichung $(1+x)^n \ge 1 + nx$ die Bedingung $x \ge -1$?
- im Induktionsanfang
+ beim Multiplizieren der IV mit $1 + x$
- beim Weglassen von $nx^2$
- gar nicht
> Nur mit $1 + x \ge 0$ bleibt das Ungleichungszeichen beim Multiplizieren erhalten.
? Ab welchem Startwert beweist man $2^n > n^2$ per Induktion?
- $n_0 = 1$
- $n_0 = 3$
- $n_0 = 4$
+ $n_0 = 5$
> Für $n = 2, 3, 4$ ist die Aussage falsch. Ab $5$ trägt der Schritt.
? Was ist $\sum_{k=1}^{n} (2k-1)$?
- $2n - 1$
+ $n^2$
- $n(n+1)$
- $\frac{n(n+1)}{2}$
> Die Summe der ersten $n$ ungeraden Zahlen ist $n^2$, z. B. $1 + 3 + 5 = 9$.

## matha-10
? Was ist an „n gerade $\Rightarrow$ n = 2k $\Rightarrow$ gerade“ als Beweistext problematisch?
- Pfeile sind in Beweisen verboten.
+ Variablen sind nicht eingeführt und Pfeile ersetzen Sätze.
- Gerade Zahlen darf man nicht als $2k$ schreiben.
- Es fehlt ein Induktionsanfang.
> „Sei $n$ gerade. Dann gibt es ein $k \in \mathbb Z$ mit $n = 2k$ …“ ist lesbar und sagt, woher $k$ kommt.
? Wie setzt man in LaTeX $x$ hoch $10$?
- <code>x^10</code>
+ <code>x^{10}</code>
- <code>x**10</code>
- <code>x_{10}</code>
> Ohne Klammern wird nur das erste Zeichen hochgestellt. <code>_</code> ist der Index.
? Welche LaTeX-Umgebung eignet sich für eine mehrzeilige, am Gleichheitszeichen ausgerichtete Rechnung?
- <code>itemize</code>
- <code>cases</code>
+ <code>align*</code>
- <code>proof</code>
> In <code>align*</code> markiert <code>&amp;</code> die Ausrichtung und <code>\\</code> den Zeilenumbruch.
? Wie bekommt man in einer LaTeX-Formel die Menge $\{1, 2\}$ mit sichtbaren Klammern?
- <code>{1,2}</code>
+ <code>\{1,2\}</code>
- <code>(1,2)</code>
- <code>[1,2]</code>
> Ungeschützte geschweifte Klammern gruppieren nur und werden nicht gedruckt.
`;

  let sec = null, cur = null;
  const flush = () => { if (cur && sec) BB.addQuiz(sec, [cur]); cur = null; };
  for (const raw of RAW.split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const tag = line[0], rest = line.slice(2);
    if (line.startsWith('## ')) { flush(); sec = line.slice(3).trim(); }
    else if (tag === '?') { flush(); cur = { q: rest, a: [], c: -1, why: '' }; }
    else if (tag === '+' && cur) { cur.c = cur.a.length; cur.a.push(rest); }
    else if (tag === '-' && cur) cur.a.push(rest);
    else if (tag === '>' && cur) cur.why += (cur.why ? '\n' : '') + rest;
  }
  flush();
})();
