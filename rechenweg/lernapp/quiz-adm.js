/* Feste Quizfragen ADM. Format: "## kapitel-id", "? Frage", "+ richtig", "- falsch", "> Begründung". Formeln in $…$. */
(function () {
  const RAW = String.raw`
## adm-1
? Was ist $\operatorname{ggT}(252, 198)$?
+ $18$
- $6$
- $36$
- $2772$
> Euklid: $252 = 1\cdot198+54$, $198 = 3\cdot54+36$, $54 = 1\cdot36+18$, $36 = 2\cdot18$. Der letzte Rest ungleich $0$ ist $18$. $2772$ ist das kgV.
? Wann ist $[a]$ in $\mathbb Z_m$ invertierbar?
+ genau dann, wenn $\operatorname{ggT}(a,m) = 1$
- genau dann, wenn $m$ prim ist
- genau dann, wenn $a < m$
- immer, wenn $a \not\equiv 0 \pmod m$
> Bézout liefert $xa + ym = 1$, also $xa \equiv 1$. In $\mathbb Z_6$ ist $2 \not\equiv 0$, aber nicht invertierbar.
? Wie viele Lösungen modulo $10$ hat $6x \equiv 4 \pmod{10}$?
+ $2$
- $0$
- $1$
- $6$
> $d = \operatorname{ggT}(6,10) = 2$ teilt $4$, also genau $d = 2$ Lösungen: $x \in \{4, 9\}$.
? Was ist $2^{1000} \bmod 13$?
+ $3$
- $1$
- $9$
- $12$
> Fermat: $2^{12} \equiv 1$. $1000 = 83\cdot 12 + 4$, also $2^{1000} \equiv 2^4 = 16 \equiv 3$. Den Exponenten reduziert man modulo $\varphi(13) = 12$.
? Bei RSA mit $n = pq$: Wie wird der private Schlüssel $d$ berechnet?
+ $d \equiv e^{-1} \pmod{\varphi(n)}$
- $d \equiv e^{-1} \pmod n$
- $d = \varphi(n) - e$
- $d \equiv e^{-1} \pmod{p+q}$
> Es muss $ed \equiv 1 \pmod{(p-1)(q-1)}$ gelten, dann ist $m^{ed} \equiv m$ nach Fermat und Chinesischem Restsatz.

## adm-2
? Was ist die Negation von $A \Rightarrow B$?
+ $A \wedge \neg B$
- $\neg A \Rightarrow \neg B$
- $\neg A \wedge B$
- $B \Rightarrow A$
> $A \Rightarrow B \equiv \neg A \vee B$. De Morgan ergibt $\neg(\neg A \vee B) \equiv A \wedge \neg B$: Ein Gegenbeispiel hat $A$ wahr und $B$ falsch.
? Wozu ist $A \Rightarrow B$ äquivalent?
+ $\neg B \Rightarrow \neg A$
- $B \Rightarrow A$
- $\neg A \Rightarrow \neg B$
- $A \wedge B$
> Das ist die Kontraposition. Die Umkehrung $B \Rightarrow A$ und die dazu äquivalente Aussage $\neg A \Rightarrow \neg B$ sind im Allgemeinen nicht gleichwertig zu $A \Rightarrow B$.
? Du willst $2^n > n^2$ per Induktion beweisen. Ab welchem Startwert funktioniert das?
+ $n_0 = 5$
- $n_0 = 1$
- $n_0 = 3$
- $n_0 = 4$
> Für $n = 2, 3, 4$ gilt die Ungleichung nicht ($4 = 4$, $8 < 9$, $16 = 16$). Ab $n = 5$ ($32 > 25$) trägt der Schritt.
? Warum braucht der Beweis „jedes $n \ge 8$ ist $3a + 5b$“ drei Startwerte?
+ weil der Schritt auf $n - 3$ zurückgreift
- weil $3$ und $5$ prim sind
- weil starke Induktion immer drei Startwerte braucht
- weil $8 = 3 + 5$ ist
> Der Schritt schließt von $n - 3$ auf $n$. Damit alle $n \ge 11$ erreichbar sind, müssen $8, 9, 10$ direkt gezeigt werden.
? Was ist die Negation von $\forall x\, \exists y: x < y$?
+ $\exists x\, \forall y: x \ge y$
- $\forall x\, \exists y: x \ge y$
- $\exists x\, \forall y: x > y$
- $\exists y\, \forall x: x < y$
> Quantoren drehen, innen negieren. $\neg(x < y)$ ist $x \ge y$, nicht $x > y$.

## adm-3
? Welche Eigenschaften hat eine Halbordnung?
+ reflexiv, antisymmetrisch, transitiv
- reflexiv, symmetrisch, transitiv
- irreflexiv, symmetrisch, transitiv
- reflexiv, antisymmetrisch, total
> Reflexiv, symmetrisch, transitiv ist eine Äquivalenzrelation. Total (je zwei vergleichbar) ist eine zusätzliche Forderung für Totalordnungen.
? In den Teilern von $12$ unter Teilbarkeit: Was ist das Supremum von $4$ und $6$?
+ $12$
- $2$
- $24$
- $6$
> In $(\mathbb N, \mid)$ ist das Supremum das kgV, das Infimum der ggT. $\operatorname{kgV}(4,6) = 12$, $\operatorname{ggT}(4,6) = 2$.
? Welche Menge ist überabzählbar?
+ $\mathcal P(\mathbb N)$
- $\mathbb Q$
- $\mathbb Z \times \mathbb Z$
- die Menge aller endlichen Wörter über $\{0,1\}$
> Satz von Cantor: Es gibt keine Surjektion $\mathbb N \to \mathcal P(\mathbb N)$. Die anderen Mengen lassen sich abzählen.
? Ist $f: \mathbb Z \to \mathbb Z$, $f(x) = 2x + 1$ bijektiv?
+ Nein, injektiv, aber nicht surjektiv.
- Ja.
- Nein, surjektiv, aber nicht injektiv.
- Nein, weder injektiv noch surjektiv.
> Aus $2a+1 = 2a'+1$ folgt $a = a'$. Gerade Zahlen haben kein Urbild. Auf $\mathbb Q$ wäre dieselbe Vorschrift bijektiv.
? Die Relation $x \sim y :\Leftrightarrow x^2 \equiv y^2 \pmod 5$ auf $\mathbb Z$ hat wie viele Äquivalenzklassen?
+ $3$
- $5$
- $2$
- $4$
> Quadrate modulo $5$: $0$, $1$ (von $\pm1$), $4$ (von $\pm2$). Drei mögliche Werte, also drei Klassen.

## adm-4
? Wie viele Lösungen hat $x_1 + x_2 + x_3 = 10$ in $\mathbb N_0$?
+ $\binom{12}{2} = 66$
- $\binom{10}{3} = 120$
- $3^{10}$
- $\binom{13}{3} = 286$
> Sterne und Striche: $10$ Sterne, $2$ Striche, also $\binom{12}{2}$.
? Wie viele Anagramme hat das Wort ANANAS?
+ $60$
- $720$
- $120$
- $20$
> $\frac{6!}{3!\,2!\,1!} = \frac{720}{12} = 60$ (drei A, zwei N, ein S).
? Drei gleiche Preise unter $10$ Personen, niemand bekommt zwei: Wie viele Möglichkeiten?
+ $\binom{10}{3} = 120$
- $10\cdot9\cdot8 = 720$
- $10^3$
- $\binom{12}{3}$
> Ohne Reihenfolge (gleiche Preise), ohne Wiederholung. $720$ wäre richtig für Gold, Silber, Bronze.
? Was ist die Summe $\sum_{k=0}^{n} \binom nk$?
+ $2^n$
- $n!$
- $n^2$
- $0$
> Binomischer Lehrsatz mit $a = b = 1$. Kombinatorisch: Anzahl aller Teilmengen einer $n$-Menge. Die alternierende Summe ist $0$.
? Wie viele Zahlen aus $\{1, \dots, 1000\}$ sind durch $2$, $3$ oder $5$ teilbar?
+ $734$
- $1033$
- $266$
- $700$
> Inklusion-Exklusion: $500 + 333 + 200 - 166 - 100 - 66 + 33 = 734$. $266$ sind die zu $30$ teilerfremden.

## adm-5
? Welche allgemeine Lösung hat $x_{n+2} = 5x_{n+1} - 6x_n$?
+ $a\cdot 2^n + b\cdot 3^n$
- $a\cdot 5^n + b\cdot 6^n$
- $(a + bn)\, 2^n$
- $a\cdot(-2)^n + b\cdot(-3)^n$
> Charakteristische Gleichung $\lambda^2 - 5\lambda + 6 = (\lambda-2)(\lambda-3) = 0$.
? Die charakteristische Gleichung hat die doppelte Nullstelle $\lambda = 2$. Welcher Ansatz ist richtig?
+ $(a + bn)\, 2^n$
- $a\cdot 2^n + b\cdot 2^n$
- $a\cdot 2^n + b\cdot 2^{-n}$
- $a\cdot n^2\, 2^n$
> $a 2^n + b 2^n$ hat nur eine freie Konstante. Bei doppelter Nullstelle ist $n\lambda^n$ die zweite Basislösung.
? Welcher Ansatz für die partikuläre Lösung von $x_{n+1} = 2x_n + 2^n$?
+ $A n\, 2^n$
- $A\cdot 2^n$
- $A n + B$
- $A$
> Resonanz: Die Basis $2$ des Störglieds ist Nullstelle von $\lambda - 2$. Der Ansatz $A 2^n$ führt auf $2A = 2A + 1$.
? Was ist die Lösung von $x_n = 2x_{n-1} + 1$, $x_0 = 0$ (Türme von Hanoi)?
+ $2^n - 1$
- $2^n$
- $2n - 1$
- $2^{n-1}$
> Fixpunkt $-1$, also $x_n = -1 + (x_0 + 1)2^n = 2^n - 1$. Probe: $0, 1, 3, 7$.
? Wann bestimmt man bei einer inhomogenen Gleichung die Konstanten aus den Anfangswerten?
+ nachdem partikuläre und homogene Lösung addiert sind
- direkt bei der homogenen Lösung
- vor dem Aufstellen der charakteristischen Gleichung
- gar nicht, die partikuläre Lösung ist schon eindeutig
> Die Anfangswerte gelten für die Gesamtlösung $x^{(p)} + x^{(h)}$. Wer sie vorher einsetzt, erhält falsche Konstanten.

## adm-6
? Ein Graph hat die Gradfolge $(3,3,3,3,3)$. Was folgt?
+ Es gibt keinen solchen Graphen.
- Er ist ein Baum.
- Er hat einen Eulerkreis.
- Er hat genau $15$ Kanten.
> Handschlaglemma: Die Gradsumme $15$ müsste $2\lvert E\rvert$ sein, also gerade.
? Wann hat ein zusammenhängender Graph einen Eulerkreis?
+ wenn jeder Knoten geraden Grad hat
- wenn jeder Knoten Grad mindestens $n/2$ hat
- wenn er bipartit ist
- wenn er genau zwei Knoten ungeraden Grades hat
> Satz von Euler. Zwei ungerade Knoten ergeben nur einen Eulerweg. Grad mindestens $n/2$ ist Dirac (Hamiltonkreis).
? Wie viele Kanten hat ein Baum mit $n$ Knoten?
+ $n - 1$
- $n$
- $\binom n2$
- $2n - 2$
> Induktion: Ein Blatt mit seiner Kante entfernen. $2n - 2$ ist die Gradsumme.
? Warum ist $K_5$ nicht planar?
+ $10 > 3\cdot 5 - 6 = 9$ Kanten
- weil er nicht bipartit ist
- weil er einen Eulerkreis hat
- weil er Kreise der Länge 3 enthält
> Planare einfache Graphen mit $v \ge 3$ haben höchstens $3v - 6$ Kanten (Folgerung aus der Euler-Formel). Dreiecke allein verhindern Planarität nicht: $K_4$ enthält Dreiecke und ist planar. Nicht bipartit zu sein ist ebenfalls kein Grund (Dreieck).
? Für welche Graphen ist Dijkstra nicht geeignet?
+ Graphen mit negativen Kantengewichten
- gerichtete Graphen
- Graphen mit Kreisen
- Graphen mit gleich großen Gewichten
> Der Korrektheitsbeweis braucht nichtnegative Gewichte: Ein später gefundener Umweg kann sonst kürzer sein als ein bereits fixierter Wert.

## adm-7
? Welche Struktur ist eine Gruppe?
+ $(\mathbb Z_7 \setminus \{0\}, \cdot)$
- $(\mathbb N, +)$
- $(\mathbb Z, \cdot)$
- $(\mathbb Z_6 \setminus \{0\}, \cdot)$
> $7$ ist prim, also sind alle Klassen außer $0$ invertierbar. In $\mathbb Z_6$ ist $2\cdot 3 = 0$, die Verknüpfung führt aus der Menge heraus.
? Eine Gruppe hat $12$ Elemente. Welche Ordnung kann ein Element **nicht** haben?
+ $5$
- $4$
- $6$
- $12$
> Lagrange: Die Ordnung eines Elements teilt die Gruppenordnung. $5 \nmid 12$.
? Wie viele Erzeuger hat $(\mathbb Z_{12}, +)$?
+ $4$
- $12$
- $6$
- $1$
> $[k]$ erzeugt genau bei $\operatorname{ggT}(k,12) = 1$: $1, 5, 7, 11$, also $\varphi(12) = 4$.
? Wann ist $\mathbb Z_m$ ein Körper?
+ genau dann, wenn $m$ eine Primzahl ist
- für alle ungeraden $m$
- genau dann, wenn $m$ eine Primzahlpotenz ist
- für alle $m \ge 2$
> Bei $m = ab$ ist $[a]$ Nullteiler. $\mathbb F_4$ existiert, ist aber nicht $\mathbb Z_4$.
? Ein Gruppenhomomorphismus $f$ ist genau dann injektiv, wenn …
+ $\ker f = \{e\}$
- $f(e) = e$
- $f$ surjektiv ist
- $\ker f = G$
> Aus $f(a) = f(b)$ folgt $f(ab^{-1}) = e$, also $ab^{-1} \in \ker f$. $f(e) = e$ gilt für jeden Homomorphismus.

## adm-8
? Wann ist das LGS $Ax = b$ lösbar?
+ wenn $\operatorname{rg}(A) = \operatorname{rg}(A \mid b)$
- wenn $\det A \ne 0$
- wenn $A$ quadratisch ist
- wenn $b \ne 0$
> $\det A \ne 0$ reicht, ist aber nicht nötig (und nur für quadratische $A$ definiert). Unlösbar genau bei einer Zeile $0 = c$ mit $c \ne 0$.
? $A$ ist eine $3\times 5$-Matrix mit Rang $3$. Welche Dimension hat $\ker A$?
+ $2$
- $3$
- $0$
- $5$
> Dimensionsformel: $\dim\ker A = n - \operatorname{rg} A = 5 - 3 = 2$.
? Was sind die Eigenwerte von $\begin{pmatrix} 4 & 1\\ 2 & 3 \end{pmatrix}$?
+ $2$ und $5$
- $4$ und $3$
- $1$ und $6$
- $-2$ und $-5$
> $\chi(\lambda) = \lambda^2 - 7\lambda + 10 = (\lambda-2)(\lambda-5)$. Kontrolle: Spur $7$, Determinante $10$.
? Was gilt für $\det(2A)$, wenn $A$ eine $3\times 3$-Matrix ist?
+ $8\det A$
- $2\det A$
- $6\det A$
- $\det A + 2$
> Jede der drei Zeilen wird mit $2$ multipliziert: $\det(\lambda A) = \lambda^n \det A$.
? Sind $(1,2,3)$, $(4,5,6)$, $(7,8,9)$ linear unabhängig?
+ Nein, $(1,2,3) - 2(4,5,6) + (7,8,9) = 0$.
- Ja, keiner ist ein Vielfaches eines anderen.
- Ja, die Determinante ist $1$.
- Nein, weil sie alle positiv sind.
> Paarweise nicht parallel reicht nicht. Gauß liefert Rang $2$, die Determinante ist $0$.

## adm-9
? Ein Code hat Minimalabstand $d = 3$. Was kann er?
+ $1$ Fehler korrigieren oder $2$ Fehler erkennen
- $3$ Fehler korrigieren
- $2$ Fehler korrigieren
- nur $1$ Fehler erkennen
> Erkennen bis $d-1 = 2$, korrigieren bis $\lfloor (d-1)/2 \rfloor = 1$.
? Wie bestimmt man den Minimalabstand eines linearen Codes am schnellsten?
+ minimales Gewicht eines Codeworts ungleich $0$
- maximales Gewicht eines Codeworts
- Anzahl der Zeilen der Generatormatrix
- Abstand der ersten beiden Codewörter
> Bei linearen Codes ist $d(x,y) = w(x+y)$ und $x + y \in C$.
? Zu $G = (I_k \mid A)$ gehört welche Kontrollmatrix?
+ $H = (A^T \mid I_{n-k})$
- $H = (A \mid I_{n-k})$
- $H = (I_k \mid A^T)$
- $H = G^T$
> Dann ist $GH^T = A + A = 0$ über $\mathbb Z_2$.
? Beim $[7,4]$-Hamming-Code ist das Syndrom gleich der dritten Spalte von $H$. Was folgt bei höchstens einem Fehler?
+ Bit $3$ ist gekippt.
- Es sind drei Fehler passiert.
- Das empfangene Wort ist ein Codewort.
- Bit $7$ ist gekippt.
> Bei einem Fehler an Stelle $i$ ist $Hy^T = He_i^T$ = $i$-te Spalte von $H$.
? Warum ist der $[7,4]$-Hamming-Code perfekt?
+ $2^4 \cdot (1 + 7) = 2^7$
- weil $d = 7$ ist
- weil er jeden Fehler korrigiert
- weil $7$ eine Primzahl ist
> Hamming-Schranke mit Gleichheit: Die Kugeln vom Radius $1$ um die $16$ Codewörter überdecken alle $128$ Wörter genau einmal.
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
