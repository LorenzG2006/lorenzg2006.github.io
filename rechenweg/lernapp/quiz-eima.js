/* Feste Quizfragen EIMA (Einführung in das mathematische Arbeiten). Format wie quiz-ori.js. Formeln in $…$. */
(function () {
  const RAW = String.raw`
## eima-werkzeug
? Wie beginnt ein Widerspruchsbeweis von „$A \Rightarrow B$“?
- Man nimmt $B$ an und folgert $A$.
+ Man nimmt $A$ und $\neg B$ an und leitet einen Widerspruch her.
- Man zeigt $B \Rightarrow A$.
- Man prüft endlich viele Beispiele.
> Der Widerspruch zeigt, dass $A \land \neg B$ unmöglich ist, also gilt $A \Rightarrow B$.
? Was zeigt man bei einem Beweis durch Kontraposition von $A \Rightarrow B$?
- $B \Rightarrow A$
+ $\neg B \Rightarrow \neg A$
- $\neg A \Rightarrow \neg B$
- $A \land B$
> $A \Rightarrow B$ und $\neg B \Rightarrow \neg A$ sind logisch äquivalent, $B \Rightarrow A$ dagegen nicht.

## eima-1.1
? Wann ist $A \Rightarrow B$ falsch?
- wenn $A$ falsch ist
- wenn $B$ wahr ist
+ genau dann, wenn $A$ wahr und $B$ falsch ist
- wenn $A$ und $B$ beide falsch sind
> Aus Falschem folgt Beliebiges: Ist $A$ falsch, ist die Implikation wahr.
? Was ist die Negation von „Jede Zahl $n \ge 2$ hat einen Primteiler“?
- „Keine Zahl $n \ge 2$ hat einen Primteiler.“
+ „Es gibt ein $n \ge 2$, das durch keine Primzahl teilbar ist.“
- „Jede Zahl $n < 2$ hat keinen Primteiler.“
- „Es gibt eine Primzahl, die keine Zahl teilt.“
> $\neg \forall n\, \exists p\; p \mid n \equiv \exists n\, \forall p\; p \nmid n$.

## eima-1.2
? Welche Aussage über $A \subseteq B$ ist richtig?
+ Jedes Element von $A$ ist Element von $B$.
- $A$ und $B$ haben ein gemeinsames Element.
- $B$ ist Element von $A$.
- $A$ ist nicht leer.
> Die leere Menge ist Teilmenge jeder Menge, die Bedingung gilt dann trivial.
? Wie viele Elemente hat die Potenzmenge einer $n$-elementigen Menge?
- $n$
- $n^2$
+ $2^n$
- $n!$
> Jedes Element ist in einer Teilmenge enthalten oder nicht, das ergibt $2^n$ Möglichkeiten.
? Welche Gleichung ist ein De-Morgan-Gesetz der Mengenlehre?
+ $(A \cup B)^c = A^c \cap B^c$
- $(A \cup B)^c = A^c \cup B^c$
- $A \cap B = A \cup B$
- $(A^c)^c = \emptyset$
> Analog gilt $(A \cap B)^c = A^c \cup B^c$.

## eima-2.1
? Was ist eine Relation zwischen $A$ und $B$?
- eine Funktion von $A$ nach $B$
+ eine Teilmenge von $A \times B$
- ein Element von $A$
- eine Partition von $A$
> Funktionen sind spezielle Relationen.
? Welche Eigenschaft hat $\le$ auf $\mathbb{N}$ nicht?
- reflexiv
- antisymmetrisch
- transitiv
+ symmetrisch
> Aus $1 \le 2$ folgt nicht $2 \le 1$. Mit reflexiv, antisymmetrisch und transitiv ist $\le$ eine Halbordnung.

## eima-2.2
? Ist „$x \sim y$ genau dann, wenn $|x - y| \le 1$“ auf $\mathbb{R}$ eine Äquivalenzrelation?
- ja
+ nein, sie ist nicht transitiv
- nein, sie ist nicht reflexiv
- nein, sie ist nicht symmetrisch
> $0 \sim 1$ und $1 \sim 2$, aber $0 \not\sim 2$.
? Ist der Schnitt zweier Äquivalenzrelationen auf derselben Menge wieder eine Äquivalenzrelation?
+ ja, immer
- nein, nie
- nur wenn beide gleich sind
- nur auf endlichen Mengen
> Reflexivität, Symmetrie und Transitivität übertragen sich jeweils einzeln auf den Schnitt (Satz 2.2.6).

## eima-2.3
? Wie viele Äquivalenzrelationen gibt es auf $\{1, 2, 3\}$?
- 3
+ 5
- 8
- 6
> Es gibt so viele wie Partitionen: eine mit einem Block, drei mit zwei Blöcken, eine mit drei Blöcken. Das ist die Bell-Zahl $B_3 = 5$.
? Was ist eine Partition einer Menge $M$?
- eine beliebige Familie von Teilmengen
+ eine Familie nichtleerer, paarweise disjunkter Teilmengen, deren Vereinigung $M$ ist
- die Potenzmenge von $M$
- eine Halbordnung auf $M$
> Die Äquivalenzklassen einer Äquivalenzrelation bilden genau so eine Partition (Satz 2.3.3).

## eima-2.4
? Was macht eine Relation $f \subseteq A \times B$ zu einer Funktion $A \to B$?
+ Jedes $a \in A$ steht mit genau einem $b \in B$ in Relation.
- Jedes $b \in B$ hat genau ein Urbild.
- $f$ ist symmetrisch.
- $A = B$.
> Linkstotal und rechtseindeutig. Dass jedes $b$ genau ein Urbild hat, ist dagegen Bijektivität.
? Ist die Komposition von Funktionen assoziativ?
+ ja, $(h \circ g) \circ f = h \circ (g \circ f)$
- nein
- nur für bijektive Funktionen
- nur für $A = B$
> Man prüft es punktweise: Beide Seiten liefern $h(g(f(x)))$ (Satz 2.4.6).

## eima-2.5
? $f$ hat eine Linksinverse. Was folgt?
+ $f$ ist injektiv.
- $f$ ist surjektiv.
- $f$ ist konstant.
- nichts
> Linksinverse ↔ injektiv (bei nichtleerer Definitionsmenge), Rechtsinverse ↔ surjektiv (Satz 2.5.10).
? $f$ hat eine Linksinverse $g_l$ und eine Rechtsinverse $g_r$. Was gilt?
- $g_l \ne g_r$
+ $g_l = g_r$, und $f$ ist bijektiv
- $f$ ist nur injektiv
- Das ist unmöglich.
> $g_l = g_l \circ (f \circ g_r) = (g_l \circ f) \circ g_r = g_r$ (Satz 2.5.8).
? Ist die Verkettung zweier Injektionen injektiv?
+ ja
- nein
- nur wenn beide surjektiv sind
- nur auf endlichen Mengen
> Aus $g(f(x)) = g(f(y))$ folgt $f(x) = f(y)$, daraus $x = y$ (Satz 2.5.5).

## eima-3.1
? Worauf beruht das Prinzip der vollständigen Induktion?
- auf dem Schubfachprinzip
+ auf dem Axiom (Nat3): Eine Menge, die 0 enthält und mit $n$ auch $n+1$, enthält ganz $\mathbb{N}$
- auf der Transitivität von $\le$
- auf dem Rekursionssatz allein
> Man betrachtet die Menge aller $n$, für die die Aussage gilt (Satz 3.1.6).
? Was garantiert der Rekursionssatz?
+ Zu Startwert und Schrittfunktion gibt es genau eine rekursiv definierte Folge.
- Jede Folge ist rekursiv.
- Jede rekursive Folge konvergiert.
- Rekursion ist dasselbe wie Induktion.
> Er rechtfertigt Definitionen wie $a_0 = c$, $a_{n+1} = g(a_n)$ (Satz 3.1.2).

## eima-3.2
? Was besagt das Wohlordnungsprinzip?
+ Jede nichtleere Teilmenge von $\mathbb{N}$ hat ein kleinstes Element.
- Jede Teilmenge von $\mathbb{N}$ hat ein größtes Element.
- $\mathbb{N}$ ist endlich.
- Jede Menge ist wohlgeordnet.
> Damit führt man Beweise über ein „kleinstes Gegenbeispiel“ (Satz 3.2.2).
? Wie unterscheidet sich die starke Induktion von der gewöhnlichen?
- Sie braucht keinen Induktionsanfang.
+ Im Schritt darf man die Aussage für alle $k < n$ verwenden, nicht nur für $n - 1$.
- Sie gilt nur für gerade $n$.
- Sie ist schwächer.
> Sie ist gleich stark wie die gewöhnliche Induktion, aber oft bequemer, z. B. für die Primfaktorzerlegung (Satz 3.2.5).

## eima-3.3
? Welches Gesetz gilt für die Addition auf $\mathbb{N}$?
+ Kommutativität: $m + n = n + m$
- $m + n = m \cdot n$
- $m + 1 = m$
- Jede Zahl hat ein additives Inverses in $\mathbb{N}$.
> Additive Inverse gibt es erst in $\mathbb{Z}$.

## eima-3.4
? Was besagt das Schubfachprinzip?
+ Verteilt man $n + 1$ Objekte auf $n$ Schubfächer, liegen in mindestens einem Fach mindestens zwei Objekte.
- Jedes Schubfach enthält genau ein Objekt.
- Es gibt immer ein leeres Schubfach.
- Objekte lassen sich nie gleichmäßig verteilen.
> Äquivalent: Es gibt keine injektive Abbildung von einer $(n+1)$- in eine $n$-elementige Menge (Satz 3.4.1).
? Für eine Abbildung $f: M \to M$ auf einer endlichen Menge gilt …
- injektiv und surjektiv sind unabhängig.
+ $f$ injektiv $\Leftrightarrow$ $f$ surjektiv.
- $f$ ist immer bijektiv.
- $f$ ist nie surjektiv.
> Auf unendlichen Mengen gilt das nicht, Gegenbeispiel $n \mapsto n + 1$ auf $\mathbb{N}$ (Satz 3.4.5).

## eima-3.5
? Warum gibt es unendlich viele Primzahlen?
+ Wären $p_1, \ldots, p_N$ alle, so hätte $1 + p_1 \cdots p_N$ einen Primteiler, der keines der $p_i$ ist.
- weil jede Zahl prim ist
- weil $1 + p_1 \cdots p_N$ immer prim ist
- weil die Primzahlen immer dichter werden
> Achtung: $1 + p_1 \cdots p_N$ ist nicht immer prim, z. B. $1 + 2 \cdot 3 \cdot 5 \cdot 7 \cdot 11 \cdot 13 = 30031 = 59 \cdot 509$.
? Mit welcher Technik beweist man die Existenz der Primfaktorzerlegung am einfachsten?
- direkt ohne Induktion
+ starke Induktion: $n$ ist prim oder $n = ab$ mit $a, b < n$
- Widerspruch über die Wohlordnung allein ist unmöglich
- Schubfachprinzip
> Für $a$ und $b$ liefert die Induktionsvoraussetzung Zerlegungen, das Produkt zerlegt $n$ (Satz 3.5.3).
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
