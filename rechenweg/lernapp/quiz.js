/* Feste Quizfragen. Format: "## kapitel-id", "? Frage", "+ richtig", "- falsch", "> Begründung". Formeln in $…$. */
(function () {
  const RAW = String.raw`
## eima-werkzeug
? Du willst $A \Rightarrow B$ per Kontraposition beweisen. Was nimmst du an, und was zeigst du?
- $A$ annehmen, $B$ zeigen
+ $\neg B$ annehmen, $\neg A$ zeigen
- $\neg A$ annehmen, $\neg B$ zeigen
- $B$ annehmen, $A$ zeigen
> Kontraposition: $(A\Rightarrow B)\Leftrightarrow(\neg B\Rightarrow\neg A)$. „$\neg A \Rightarrow \neg B$“ ist die Umkehrung der Kontraposition und im Allgemeinen nicht gleichwertig.
? Wie zeigst du die Mengengleichheit $M = N$ standardmäßig?
+ $M \subseteq N$ und $N \subseteq M$ zeigen
- zeigen, dass $M$ und $N$ gleich viele Elemente haben
- ein gemeinsames Element finden
- zeigen, dass $M \cap N \ne \emptyset$
> Gleiche Mächtigkeit reicht nicht: $\{1\}$ und $\{2\}$ haben beide ein Element. Erst beide Inklusionen zusammen ergeben Gleichheit.
? Wie beweist du eine Aussage der Form $\exists x: A(x)$ am direktesten?
+ ein konkretes $x$ angeben und $A(x)$ nachrechnen
- „Sei $x$ beliebig“ schreiben und $A(x)$ zeigen
- $A(0)$ und $A(n) \Rightarrow A(n+1)$ zeigen
- zeigen, dass $\neg A(x)$ für ein $x$ gilt
> Existenzaussagen beweist man durch Konstruktion eines Zeugen. „Sei $x$ beliebig“ ist das Schema für $\forall$-Aussagen.

## eima-1.1
? Wann ist die Implikation $A \Rightarrow B$ falsch?
+ genau dann, wenn $A$ wahr und $B$ falsch ist
- genau dann, wenn $A$ falsch ist
- genau dann, wenn $B$ falsch ist
- wenn $A$ und $B$ verschiedene Wahrheitswerte haben
> Die Wahrheitstafel hat nur eine F-Zeile: $W \Rightarrow F$. Aus einer falschen Voraussetzung folgt alles.
? Was ist die Negation von $\forall x \in M\ \exists y \in M: x < y$?
+ $\exists x \in M\ \forall y \in M: x \ge y$
- $\forall x \in M\ \exists y \in M: x \ge y$
- $\exists x \in M\ \forall y \in M: x > y$
- $\exists x \in M\ \forall y \in M: x < y$
> Quantoren von links nach rechts drehen, Bereiche bleiben, innen negieren: $\neg(x<y) \equiv x \ge y$ (nicht $x > y$).
? Welche Aussageform ist **keine** Tautologie?
- $A \vee \neg A$
- $(A\Rightarrow B)\Leftrightarrow(\neg B\Rightarrow\neg A)$
+ $(A\Rightarrow B)\Rightarrow(B\Rightarrow A)$
- $\neg(A\wedge B)\Leftrightarrow(\neg A\vee\neg B)$
> Gegenbelegung: $A = F$, $B = W$. Dann ist $A \Rightarrow B$ wahr, aber $B \Rightarrow A$ falsch, also die ganze Implikation falsch. Eine Implikation darf man nicht umdrehen.
? Ist in $\mathbb N$ die Aussage $\exists y\ \forall x: y > x$ wahr?
- Ja, man nimmt $y = x + 1$.
+ Nein: Es müsste ein $y$ geben, das größer als alle $x$ ist, also auch größer als $y$ selbst.
- Ja, weil $\mathbb N$ unendlich ist.
- Das hängt davon ab, ob $0 \in \mathbb N$.
> Bei $\exists y\,\forall x$ wird $y$ **vor** $x$ gewählt und darf nicht von $x$ abhängen. $y = x+1$ beantwortet die andere Aussage $\forall x\,\exists y$.
? Welche Aussage ist äquivalent zu $\neg(A \Rightarrow B)$?
+ $A \wedge \neg B$
- $\neg A \Rightarrow \neg B$
- $\neg A \vee B$
- $\neg A \wedge B$
> $A \Rightarrow B \equiv \neg A \vee B$; De Morgan liefert $\neg(\neg A \vee B) \equiv A \wedge \neg B$. So baut man ein Gegenbeispiel zu einer Implikation.

## eima-1.2
? Wie viele Elemente hat $\mathcal P(\{1,2,3\})$?
- 3
- 6
+ 8
- 9
> Jedes der 3 Elemente ist drin oder nicht: $2^3 = 8$ Teilmengen, inklusive $\emptyset$ und der ganzen Menge.
? Sei $M = \{1, 2\}$. Welche Aussage ist **falsch**?
- $\emptyset \subseteq M$
- $\emptyset \in \mathcal P(M)$
+ $\emptyset \in M$
- $\{1\} \in \mathcal P(M)$
> Die Elemente von $M$ sind 1 und 2. $\emptyset$ ist Teilmenge jeder Menge, aber nur dann Element, wenn es ausdrücklich dazugehört.
? Sei $A = \{1,2\}$, $B = \{2,3\}$. Wie viele Elemente hat $A \times B$, und liegt $(2,2)$ darin?
+ 4 Elemente, $(2,2)$ liegt darin
- 3 Elemente, $(2,2)$ liegt darin
- 4 Elemente, $(2,2)$ liegt nicht darin
- 2 Elemente, nämlich $(1,3)$ und $(2,2)$
> $A \times B = \{(1,2),(1,3),(2,2),(2,3)\}$: erste Komponente aus $A$, zweite aus $B$, $2 \cdot 2 = 4$ Paare.
? Welche Menge ist gleich $M \setminus (A \cap B)$?
+ $(M\setminus A)\cup(M\setminus B)$
- $(M\setminus A)\cap(M\setminus B)$
- $(M\setminus A)\cap B$
- $M \setminus A \setminus B$
> De Morgan für Mengen: $x \notin A \cap B \Leftrightarrow x \notin A \vee x \notin B$.

## eima-2.1
? Was ist eine Relation in $M$ formal?
+ eine Teilmenge von $M \times M$
- eine Funktion $M \to M$
- eine Partition von $M$
- ein Element von $M \times M$
> Definition 2.1.1: $R \subseteq M \times N$, für $M = N$ eine Relation in $M$. Jede Funktion ist eine Relation, aber nicht umgekehrt.
? Welche Eigenschaften hat die Teilbarkeit $\mid$ auf $\mathbb N \setminus \{0\}$?
+ reflexiv, antisymmetrisch, transitiv, nicht symmetrisch
- reflexiv, symmetrisch, transitiv
- nur transitiv
- symmetrisch und antisymmetrisch
> $n \mid n$; aus $a \mid b$ und $b \mid a$ folgt $a = b$; aus $a \mid b$, $b \mid c$ folgt $a \mid c$. Aber $1 \mid 2$ und nicht $2 \mid 1$. Die Teilbarkeit ist also eine Halbordnung.

## eima-2.2
? $R = \{(1,1),(2,2),(1,2)\}$ auf $M = \{1,2\}$ ist …
+ reflexiv und transitiv, aber nicht symmetrisch
- eine Äquivalenzrelation
- symmetrisch, aber nicht transitiv
- weder reflexiv noch transitiv
> $(1,2) \in R$, aber $(2,1) \notin R$. Transitivität: Die einzigen Ketten sind $(1,1),(1,2)$ und $(1,2),(2,2)$, beide liefern $(1,2) \in R$.
? Die leere Relation auf $M = \{1\}$ ist …
+ symmetrisch und transitiv, aber nicht reflexiv
- reflexiv, symmetrisch und transitiv
- gar keine Relation
- nur reflexiv
> Symmetrie und Transitivität sind „Wenn … dann“-Bedingungen und leer wahr. Reflexivität fordert $(1,1) \in R$, das fehlt.
? $R_1$, $R_2$ sind Äquivalenzrelationen auf $M$. Was gilt?
+ $R_1 \cap R_2$ ist immer eine Äquivalenzrelation, $R_1 \cup R_2$ nicht unbedingt.
- Beide, $R_1 \cap R_2$ und $R_1 \cup R_2$, sind immer Äquivalenzrelationen.
- $R_1 \cup R_2$ ist immer eine, $R_1 \cap R_2$ nicht unbedingt.
- Keine von beiden ist im Allgemeinen eine.
> Lemma 2.2.6. Bei der Vereinigung kann die Transitivität verloren gehen: Mit $(1,2) \in R_1$ und $(2,3) \in R_2$ fehlt $(1,3)$.
? $x \sim y :\Leftrightarrow x - y$ ist gerade (auf $\mathbb Z$). Ist das eine Äquivalenzrelation, und wie viele Klassen gibt es?
+ Ja, 2 Klassen (gerade und ungerade Zahlen)
- Ja, unendlich viele Klassen
- Nein, sie ist nicht transitiv
- Nein, sie ist nicht symmetrisch
> Das ist $\equiv \pmod 2$. Klassen $[0]$ (gerade) und $[1]$ (ungerade).

## eima-2.3
? Welche Menge ist eine Partition von $\{1,2,3,4\}$?
+ $\{\{1,4\},\{2\},\{3\}\}$
- $\{\{1,2\},\{2,3\},\{4\}\}$
- $\{\{1,2\},\{3\}\}$
- $\{\{1,2,3,4\},\emptyset\}$
> Die zweite verletzt (Par2) (2 liegt in zwei Blöcken), die dritte (Par1) (4 fehlt), die vierte (Par3) (leerer Block).
? Für eine Äquivalenzrelation $R$ gilt $[x]_R = [y]_R$ genau dann, wenn …
+ $xRy$
- $x = y$
- $[x]_R \cap [y]_R = \emptyset$
- $x$ und $y$ in verschiedenen Klassen liegen
> Hilfslemma: $xRy \Leftrightarrow [x] = [y] \Leftrightarrow [x] \cap [y] \ne \emptyset$. Verschiedene Elemente können dieselbe Klasse haben, z. B. $[1] = [4]$ modulo 3.
? Wie viele Elemente hat die Faktormenge von $\equiv \pmod 5$ auf $\mathbb Z$?
- unendlich viele
- 4
+ 5
- 6
> Die Klassen sind $[0], [1], [2], [3], [4]$, also $\mathbb Z_5$.
? Welche Eigenschaften braucht man im Beweis von Satz 2.3.3 (1) für (Par2)?
+ Symmetrie und Transitivität
- nur die Reflexivität
- Antisymmetrie
- Reflexivität und Antisymmetrie
> Aus $z \in [x] \cap [y]$ folgt mit Symmetrie und Transitivität $xRy$ und damit $[x] = [y]$. Die Reflexivität braucht man für (Par1) und (Par3).

## eima-2.4
? Welche Relation ist eine Funktion $\{1,2\} \to \{a,b\}$?
+ $\{(1,a),(2,a)\}$
- $\{(1,a)\}$
- $\{(1,a),(1,b),(2,b)\}$
- $\{(1,a),(2,b),(3,a)\}$
> Die zweite verletzt (Fun1) (2 hat keinen Wert), die dritte (Fun2) (1 hat zwei Werte), die vierte ist keine Teilmenge von $\{1,2\} \times \{a,b\}$. Dass 1 und 2 denselben Wert haben, ist erlaubt.
? Sei $f: \mathbb Z \to \mathbb Z$, $f(x) = x^2$. Was ist $f^{-1}(\{4,5\})$?
+ $\{-2, 2\}$
- $\{2\}$
- $\{16, 25\}$
- nicht definiert, weil $f$ nicht bijektiv ist
> Das Urbild existiert immer: alle $x$ mit $f(x) \in \{4,5\}$. Die 5 hat kein Urbild in $\mathbb Z$.
? Welche Aussage gilt für jede Funktion $f$?
+ $f(A_1 \cap A_2) \subseteq f(A_1) \cap f(A_2)$
- $f(A_1 \cap A_2) = f(A_1) \cap f(A_2)$
- $f^{-1}(f(A)) = A$
- $f(f^{-1}(B)) = B$
> Gleichheit beim Schnitt gilt nur für injektives $f$. Allgemein gilt $f^{-1}(f(A)) \supseteq A$ und $f(f^{-1}(B)) \subseteq B$.
? Was bedeutet $(g \circ f)(x)$?
+ zuerst $f$, dann $g$: $g(f(x))$
- zuerst $g$, dann $f$: $f(g(x))$
- das Produkt $g(x) \cdot f(x)$
- das geordnete Paar $(g(x), f(x))$
> Definition 2.4.4: Die Komposition wird von rechts nach links gelesen.

## eima-2.5
? $f: \mathbb N \to \mathbb N$, $f(n) = 2n$ ist …
+ injektiv, aber nicht surjektiv
- surjektiv, aber nicht injektiv
- bijektiv
- weder injektiv noch surjektiv
> $2n_1 = 2n_2 \Rightarrow n_1 = n_2$. Ungerade Zahlen werden nicht getroffen.
? Wenn $g \circ f$ injektiv ist, dann ist sicher …
+ $f$ injektiv
- $g$ injektiv
- $f$ surjektiv
- $g$ bijektiv
> Aus $f(x_1) = f(x_2)$ folgt $g(f(x_1)) = g(f(x_2))$, also $x_1 = x_2$. Über $g$ weiß man nichts (Beispiel im Text: $g \circ f = \mathrm{id}$ mit nicht injektivem $g$).
? Für nichtleeres $M$ und $f: M \to N$ gilt: $f$ hat eine Linksinverse genau dann, wenn …
+ $f$ injektiv ist
- $f$ surjektiv ist
- $f$ bijektiv ist
- $M = N$
> Satz 2.5.10 (1). Linksinverse = inverse Relation auf $f(M)$, außerhalb konstant $x_0$.
? $f: \{1,2,3\} \to \{a,b\}$ mit $f(1) = f(2) = a$, $f(3) = b$. Wie viele Rechtsinversen hat $f$?
- 1
+ 2
- 3
- keine, weil $f$ nicht injektiv ist
> Eine Rechtsinverse wählt für jedes $y$ ein Urbild: für $a$ zwei Möglichkeiten (1 oder 2), für $b$ eine (3). Also $2 \cdot 1 = 2$.
? Welcher Schritt in $g_l = g_l\circ\mathrm{id}_N = g_l\circ(f\circ g_r) = (g_l\circ f)\circ g_r = \mathrm{id}_M\circ g_r = g_r$ benutzt die Assoziativität?
- $g_l = g_l \circ \mathrm{id}_N$
- $g_l\circ\mathrm{id}_N = g_l\circ(f\circ g_r)$
+ $g_l\circ(f\circ g_r) = (g_l\circ f)\circ g_r$
- $\mathrm{id}_M\circ g_r = g_r$
> Proposition 2.4.6. Die anderen Schritte benutzen die Identität bzw. die Voraussetzungen Rechts- und Linksinverse.

## eima-3.1
? Ein „Modell“ mit $0 \mapsto 1 \mapsto 2 \mapsto 1$ (der Nachfolger von 2 ist 1) verletzt welches Axiom?
+ (Nat1): Der Nachfolger ist nicht injektiv, 0 und 2 haben beide den Nachfolger 1.
- (Nat2): 0 ist ein Nachfolger.
- (Nat3): das Induktionsaxiom
- keines, es ist ein Modell
> 0 ist hier niemandes Nachfolger, (Nat2) gilt also. Läuft die Kette zurück auf 0, ist dagegen (Nat2) verletzt.
? $A(n)$: „$n = n + 1$“. Was stimmt?
+ Der Induktionsschritt gilt, aber der Induktionsanfang ist falsch, also beweist man nichts.
- Die Aussage gilt für alle $n$ per Induktion.
- Der Induktionsschritt ist falsch.
- Induktion ist auf solche Aussagen nicht anwendbar.
> Aus $n = n+1$ folgt $n+1 = n+2$, der Schritt ist also korrekt. Ohne Induktionsanfang ist das wertlos.
? Was liefert der Rekursionssatz 3.1.2?
+ genau eine Funktion $\varphi$ mit $\varphi(x_0) = y_0$ und $\varphi \circ f = g \circ \varphi$
- mindestens eine Funktion, aber nicht unbedingt eindeutig
- eine Bijektion $X \to Y$
- die Induktionsregel
> Existenz und Eindeutigkeit. Bijektiv wird $\varphi$ erst in 3.1.3, wenn auch $\langle Y, y_0, g \rangle$ die Peano-Axiome erfüllt.
? Welche Umformung ist der Kern des Induktionsschritts beim Gauß-Beweis?
+ $\sum_{k=0}^{n+1} k = \sum_{k=0}^{n} k + (n+1)$
- $\sum_{k=0}^{n+1} k = (n+1)\sum_{k=0}^{n} k$
- $\sum_{k=0}^{n+1} k = \frac{(n+1)(n+2)}{2}$ (ohne weitere Begründung)
- $\sum_{k=0}^{n} k = \sum_{k=1}^{n} k$
> Man spaltet den letzten Summanden ab, damit die IV anwendbar wird. Die dritte Option ist die Behauptung selbst.

## eima-3.2
? Welche Menge hat kein kleinstes Element?
+ $\mathbb Z$
- $\{n \in \mathbb N : n > 5\}$
- die Menge der Primzahlen
- $\{n \in \mathbb N : n^2 > 50\}$
> Die Wohlordnung gilt für nichtleere Teilmengen von $\mathbb N$. $\mathbb Z$ ist keine solche und hat kein kleinstes Element.
? Braucht starke Induktion (Satz 3.2.5) einen eigenen Induktionsanfang?
+ Nein. Für $n = 0$ ist „$\forall m < 0: A(m)$“ leer wahr, die Voraussetzung verlangt also schon $A(0)$.
- Ja, immer $A(0)$ und $A(1)$.
- Ja, sonst ist der Beweis ungültig.
- Nur wenn $A$ eine Ungleichung ist.
> In der Praxis behandelt man kleine Fälle trotzdem oft getrennt, weil der Schritt dort anders aussieht (z. B. $n$ prim in 3.5.3).
? Welche Idee steckt im Beweis der starken Induktion?
+ ein kleinstes Gegenbeispiel betrachten und zum Widerspruch führen
- von $n$ auf $n+1$ schließen
- eine Bijektion auf $M_n$ konstruieren
- das Schubfachprinzip
> Wäre $M = \{n : A(n) \text{ falsch}\}$ nicht leer, hätte es nach der Wohlordnung ein kleinstes Element, für das die Voraussetzung $A$ erzwingt.

## eima-3.3
? Welche rekursive Gleichung folgt aus $m + n = S^{(n)}(m)$?
+ $m + S(n) = S(m + n)$
- $S(m) + n = m + n$
- $m + S(n) = S(m) \cdot n$
- $m + 0 = 0$
> $m + S(n) = S^{(n+1)}(m) = S(S^{(n)}(m)) = S(m+n)$. Zusammen mit $m + 0 = m$ trägt das alle Induktionsbeweise über $+$.
? Für welche $n \in \mathbb N$ gilt $2^n > n^2$?
+ für $n = 0, 1$ und alle $n \ge 5$
- für alle $n \ge 1$
- nur für $n \ge 5$
- für alle $n$
> $n = 2, 3, 4$: $4 \not> 4$, $8 \not> 9$, $16 \not> 16$. Der Induktionsbeweis braucht deshalb den Startwert 5.
? Warum braucht der Beweis von $F_n < 2^n$ zwei Anfangswerte?
+ Weil der Schritt auf $F_n$ und $F_{n+1}$ zugreift
- Weil $F_0 = 0$ ist
- Weil die Aussage für $n = 1$ falsch ist
- Weil Fibonacci-Zahlen nicht rekursiv definiert sind
> Induktion mit $k+1$ Anfangswerten (3.3.7–3.3.9): Der Schritt $A(n) \wedge A(n+1) \Rightarrow A(n+2)$ braucht zwei Startfälle.

## eima-3.4
? Was folgt aus dem Schubfachprinzip für 13 Personen?
+ Mindestens zwei haben im selben Monat Geburtstag.
- Mindestens zwei haben am selben Tag Geburtstag.
- Jeder Monat kommt mindestens einmal vor.
- Genau ein Monat kommt doppelt vor.
> 13 Personen, 12 Monate: Es gibt keine injektive Funktion $M_{13} \to M_{12}$.
? Welche Funktion zeigt, dass Satz 3.4.5 für unendliche Mengen falsch ist?
+ $S: \mathbb N \to \mathbb N$, $n \mapsto n+1$ (injektiv, nicht surjektiv)
- $\mathrm{id}_{\mathbb N}$
- $n \mapsto 0$
- $n \mapsto n^2$ auf $M_5$
> $S$ ist injektiv (Nat1), trifft aber 0 nicht (Nat2).
? Wie groß ist $\lvert \mathrm{Sym}(M_4) \rvert$?
- 4
- 16
+ 24
- 256
> Satz 3.4.7: $\lvert\mathrm{Sym}(M_n)\rvert = n!$, also $4! = 24$. 256 wäre die Anzahl aller Funktionen $M_4 \to M_4$.
? Wie viele ganze Zahlen musst du mindestens nehmen, damit sicher zwei denselben Rest modulo 7 haben?
- 7
+ 8
- 14
- 49
> 7 mögliche Reste. Bei 7 Zahlen können alle verschieden sein, bei 8 nicht mehr.

## eima-3.5
? Ist 1 eine Primzahl?
+ Nein, Definition 3.5.2 verlangt $p \ge 2$.
- Ja, sie hat nur die Teiler 1 und sich selbst.
- Das ist Konvention, beides ist üblich.
- Nur in $\mathbb N$ mit 0.
> Sonst wäre die Primfaktorzerlegung nicht eindeutig: $6 = 2 \cdot 3 = 1 \cdot 2 \cdot 3$.
? $2\cdot3\cdot5\cdot7\cdot11\cdot13 + 1 = 30031$. Was folgt daraus für Euklids Beweis?
+ 30031 ist nicht prim ($59 \cdot 509$), der Beweis bleibt trotzdem korrekt.
- Der Beweis ist falsch.
- 30031 ist prim, wie der Beweis zeigt.
- Der Beweis funktioniert nur für die ersten fünf Primzahlen.
> Der Beweis sagt nur, dass die Primteiler von $1 + p_1\cdots p_N$ nicht in der Liste stehen. Hier sind das 59 und 509.
? Mit welcher Technik wird Satz 3.5.3 (Existenz der Primfaktorzerlegung) bewiesen?
+ starke Induktion
- Widerspruch mit dem Schubfachprinzip
- gewöhnliche Induktion von $n$ auf $n+1$
- Kontraposition
> Für $n = ab$ braucht man die Aussage für $a$ und $b$, die beide kleiner als $n$, aber nicht $n - 1$ sind.
? Warum kann im Euklid-Beweis $p$ nicht sowohl $n = 1 + p_1\cdots p_N$ als auch $p_1 \cdots p_N$ teilen?
+ Dann teilte $p$ auch die Differenz 1, aber $p \ge 2$.
- Weil $n$ prim ist.
- Weil $p$ größer als $n$ ist.
- Weil $p_1 \cdots p_N$ gerade ist.
> Teilt $p$ zwei Zahlen, teilt es ihre Differenz.

## gds-1
? Welchen Wert hat $(101101)_2$?
- 41
+ 45
- 53
- 90
> $32 + 8 + 4 + 1 = 45$, oder per Horner: $1 \to 2 \to 5 \to 11 \to 22 \to 45$.
? Wie sieht $-1$ im 8-Bit-Zweierkomplement aus?
- <code>1000 0001</code>
- <code>1111 1110</code>
+ <code>1111 1111</code>
- <code>0111 1111</code>
> $1 = 0000\,0001$, invertieren $1111\,1110$, plus 1 ergibt $1111\,1111$. <code>1000 0001</code> wäre Vorzeichen+Betrag, <code>1111 1110</code> Einerkomplement.
? Welchen Zahlenbereich hat das 8-Bit-Zweierkomplement?
+ $-128$ bis $127$
- $-127$ bis $127$
- $-127$ bis $128$
- $0$ bis $255$
> $[-2^{n-1}, 2^{n-1}-1]$. Es gibt nur eine Null, deshalb ist eine negative Zahl mehr darstellbar.
? <code>0110 0000</code> + <code>0110 0000</code> im 8-Bit-Zweierkomplement ergibt …
+ <code>1100 0000</code>, also $-64$: Überlauf
- <code>1100 0000</code>, also $192$: korrekt
- <code>0100 0000</code> mit Übertrag, kein Überlauf
- eine Fehlermeldung
> $96 + 96 = 192 > 127$. Beide Summanden positiv, Ergebnis negativ: Überlauf.
? IEEE 754 Single: gespeicherter Exponent $E = 0$, Mantisse $m \ne 0$. Was ist das?
+ eine denormalisierte Zahl $(-1)^s \cdot 0.m \cdot 2^{-126}$
- $\pm 0$
- NaN
- eine normalisierte Zahl mit Exponent $-127$
> $E = e_{\min} - 1$ markiert denormalisierte Zahlen, der Exponent wird aber als $e_{\min} = -126$ gerechnet.
? Wie groß ist der Exzess (Bias) des Exponenten bei IEEE 754 Single?
- 126
+ 127
- 128
- 255
> Exzess $= -e_{\min} + 1 = 127$. Der Bereich der gespeicherten Werte ist $[0, 255]$, normalisiert $1$ bis $254$.
? Warum ist $0.1$ in keinem Binärformat exakt darstellbar?
+ Der gekürzte Nenner 10 enthält den Primfaktor 5, der kein Faktor von 2 ist.
- Weil $0.1$ irrational ist.
- Weil die Mantisse zu kurz ist; mit 64 Bit ginge es.
- Weil $0.1 < 1$ ist.
> $0.1 = (0.0\overline{0011})_2$ ist periodisch. Auch Double speichert nur eine Näherung.
? Welche Rechengesetze gelten für Gleitkomma-Addition?
+ kommutativ, aber nicht assoziativ
- assoziativ, aber nicht kommutativ
- kommutativ und assoziativ
- weder kommutativ noch assoziativ
> $a \oplus b = \square(a+b) = \square(b+a)$. Weil nach jeder Operation gerundet wird, hängt das Ergebnis aber von der Klammerung ab (Absorption).
? Nach dem Angleichen ist $GRS = 100$ und das letzte Mantissenbit ist 1. Was macht round to even?
+ aufrunden
- abrunden
- abschneiden
- das Sticky-Bit neu berechnen
> $GRS = 100$ ist genau die Mitte. Round to even wählt den Nachbarn mit gerader letzter Stelle; bei lsb $= 1$ ist das der obere.
? Wann tritt Auslöschung auf?
+ bei der Subtraktion fast gleich großer Zahlen
- bei der Addition einer sehr kleinen zu einer sehr großen Zahl
- bei der Multiplikation zweier großer Zahlen
- bei Division durch 0
> Die vorderen Stellen heben sich auf, übrig bleiben die ungenauen hinteren. Die zweite Option ist Absorption.

## gds-2
? Welche Menge ist ein Präfixcode?
+ $\{0, 10, 110, 111\}$
- $\{0, 01, 11\}$
- $\{1, 10, 100\}$
- $\{00, 0, 1\}$
> In den anderen ist jeweils ein Codewort Präfix eines anderen: $0$ von $01$, $1$ von $10$, $0$ von $00$.
? Gibt es einen binären Präfixcode mit den Codewortlängen $1, 2, 2, 3$?
- Ja, z. B. $\{0, 10, 11, 110\}$
+ Nein, denn $\tfrac12 + \tfrac14 + \tfrac14 + \tfrac18 > 1$
- Ja, die Kraft-Summe ist genau 1
- Das hängt von den Wahrscheinlichkeiten ab
> Kraft-Ungleichung: Die Summe ist $\tfrac98 > 1$. Im Vorschlag ist $11$ Präfix von $110$.
? Welche Entropie hat eine Quelle mit 4 gleich wahrscheinlichen Zeichen?
- 1 Bit
+ 2 Bit
- 4 Bit
- 0.25 Bit
> $H = -4 \cdot \tfrac14 \log_2 \tfrac14 = 2 = \log_2 4$, das Maximum für 4 Zeichen.
? Ein Code hat $d_{\min} = 5$. Wie viele Fehler erkennt bzw. korrigiert er?
+ erkennt 4, korrigiert 2
- erkennt 5, korrigiert 2
- erkennt 4, korrigiert 4
- erkennt 2, korrigiert 1
> Erkennen bis $d_{\min} - 1 = 4$, korrigieren bis $\lfloor 4/2 \rfloor = 2$.
? Beim Hamming(7,4)-Code ergibt sich das Syndrom $(s_4 s_2 s_1) = 101$. Was tust du?
+ Bit an Position 5 umkippen
- Bit an Position 3 umkippen
- Das Wort ist fehlerfrei.
- Zwei Fehler, nicht korrigierbar
> Das Syndrom ist die Binärdarstellung der fehlerhaften Position: $(101)_2 = 5$.

## gds-3
? $F \models G$ gilt genau dann, wenn …
+ $F \wedge \neg G$ unerfüllbar ist
- $F \wedge G$ erfüllbar ist
- $G \to F$ gültig ist
- $\neg F \wedge G$ unerfüllbar ist
> $F \models G \iff F \to G$ gültig $\iff F \wedge \neg G$ unerfüllbar. Darauf beruht die Resolution.
? Welche Formel ist eine KNF von $p \oplus q$?
+ $(p \vee q) \wedge (\neg p \vee \neg q)$
- $(p \wedge \neg q) \vee (\neg p \wedge q)$
- $(p \vee \neg q) \wedge (\neg p \vee q)$
- $p \wedge q$
> Aus den 0-Zeilen $(0,0)$ und $(1,1)$. Die zweite Option ist die DNF, die dritte ist $p \leftrightarrow q$.
? Welche Junktorenmenge ist **nicht** funktional vollständig?
+ $\{\wedge, \vee\}$
- $\{\neg, \wedge\}$
- $\{\text{NAND}\}$
- $\{\neg, \vee\}$
> Mit $\wedge$ und $\vee$ allein entstehen nur monotone Funktionen, $\neg$ lässt sich nicht bauen.
? Was ist die Resolvente von $\{p, q\}$ und $\{\neg p, r\}$?
+ $\{q, r\}$
- $\{p, \neg p, q, r\}$
- $\square$
- $\{q\}$
> Man streicht das komplementäre Paar $p$ / $\neg p$ und vereinigt den Rest.
? Die Formel $p \to (q \to p)$ ist …
+ gültig
- erfüllbar, aber nicht gültig
- unerfüllbar
- nicht wohlgeformt
> Falsch wäre sie nur mit $p = 1$ und $q \to p$ falsch, also $p = 0$. Widerspruch.

## gds-4
? Wie sieht das ROBDD einer Tautologie aus?
+ nur der Terminalknoten 1
- ein vollständiger Entscheidungsbaum
- ein Knoten pro Variable
- nur der Terminalknoten 0
> Kanonizität: Die konstante Funktion 1 hat genau ein ROBDD, den Terminal 1.
? Was entfernt die Eliminationsregel?
+ Knoten, deren 0- und 1-Kante zum selben Nachfolger führen
- isomorphe Teilgraphen
- den Terminalknoten 0
- Variablen, die in der Formel vorkommen
> low = high heißt: Die Variable spielt hier keine Rolle. Isomorphe Teilgraphen fasst die Verschmelzungsregel zusammen.
? Wie groß ist das ROBDD von $x_1y_1 \vee \dots \vee x_ny_n$ mit der Ordnung $x_1 < \dots < x_n < y_1 < \dots < y_n$?
+ exponentiell in $n$
- linear in $n$
- konstant
- quadratisch in $n$
> Man muss sich alle $x$-Werte merken, bevor das erste $y$ kommt. Bei verzahnter Ordnung ist es linear.

## gds-5
? Volladdierer mit $a = b = c_{in} = 1$: Was kommt heraus?
+ $c_{out} = 1$, $s = 1$
- $c_{out} = 1$, $s = 0$
- $c_{out} = 0$, $s = 1$
- $c_{out} = 0$, $s = 0$
> $1 + 1 + 1 = 3 = (11)_2$.
? Im KV-Diagramm mit 3 Variablen fasst du einen Viererblock zusammen. Wie viele Literale hat der Term?
+ 1
- 2
- 3
- 4
> Ein Block aus $2^k$ Feldern eliminiert $k$ Variablen: $3 - 2 = 1$.
? Was unterscheidet ein Schaltwerk von einem Schaltnetz?
+ Es hat Speicher (Rückkopplung); der Ausgang hängt auch vom Zustand ab.
- Es verwendet nur NAND-Gatter.
- Es ist schneller.
- Es hat keine Eingänge.
> Schaltnetze sind rein kombinatorisch. Schaltwerke (Latches, Flipflops, Register) sind endliche Automaten.
? Welche Eingabe ist beim RS-Latch verboten?
+ $S = R = 1$
- $S = R = 0$
- $S = 1, R = 0$
- $S = 0, R = 1$
> $S = R = 0$ hält den Zustand; $S = R = 1$ setzt und löscht gleichzeitig.
? Wie rechnet ein Ripple-Carry-Addierer $a - b$ im Zweierkomplement?
+ $b$ invertieren und $c_{in} = 1$ setzen
- $a$ invertieren und $c_{in} = 1$ setzen
- $b$ invertieren und $c_{in} = 0$ setzen
- Er braucht eine eigene Subtrahierer-Schaltung.
> $a - b = a + \overline{b} + 1$.

## gds-6
? Welche Formel übersetzt „Jeder Student besucht eine LVA“?
+ $\forall x\,(S(x) \to \exists y\,(L(y) \wedge B(x,y)))$
- $\forall x\,(S(x) \wedge \exists y\,(L(y) \wedge B(x,y)))$
- $\forall x\,(S(x) \to \exists y\,(L(y) \to B(x,y)))$
- $\exists y\,\forall x\,(S(x) \to L(y) \wedge B(x,y))$
> $\forall$ geht mit $\to$, $\exists$ mit $\wedge$. Die letzte Option behauptet, dass alle Studenten **dieselbe** LVA besuchen.
? Welche Äquivalenz gilt **nicht** allgemein?
+ $\forall x\,(F \vee G) \equiv \forall x F \vee \forall x G$
- $\forall x\,(F \wedge G) \equiv \forall x F \wedge \forall x G$
- $\exists x\,(F \vee G) \equiv \exists x F \vee \exists x G$
- $\neg\forall x F \equiv \exists x \neg F$
> Jede Zahl ist gerade oder ungerade, aber weder sind alle gerade noch alle ungerade.
? Welche Variablen sind in $\forall x\, P(x, y)$ frei?
+ nur $y$
- nur $x$
- $x$ und $y$
- keine
> $x$ ist durch $\forall x$ gebunden. Weil $y$ frei ist, ist die Formel kein Satz.
? Ist $\forall x\,\exists y\,(x < y)$ in der Struktur mit $U = \{0,1,2\}$ und dem üblichen $<$ wahr?
+ Nein, für $x = 2$ gibt es kein größeres $y$.
- Ja, man nimmt $y = x + 1$.
- Ja, weil $U$ nichtleer ist.
- Die Frage ist nicht entscheidbar.
> In $\mathbb N$ wäre sie wahr. Die Formel ist erfüllbar, aber nicht gültig.

## gds-7
? Ein NEA hat 4 Zustände. Wie viele Zustände hat der DEA aus der Potenzmengenkonstruktion höchstens?
- 4
- 8
+ 16
- 24
> Zustände sind Teilmengen: $2^4 = 16$. Meist sind nur wenige davon erreichbar.
? Im DEA „durch 3 teilbare Binärzahlen“ (Zustand = Rest): In welchem Zustand bist du nach dem Wort $10$?
- $r_0$
- $r_1$
+ $r_2$
- Das Wort wird verworfen, bevor es endet.
> $r_0 \xrightarrow{1} r_1$ (Rest 1), $r_1 \xrightarrow{0} r_2$ (Rest $2 \cdot 1 + 0 = 2$). $(10)_2 = 2$.
? Wann akzeptiert ein NEA das Wort $w$?
+ wenn mindestens ein Lauf auf $w$ in einem Endzustand endet
- wenn alle Läufe in Endzuständen enden
- wenn genau ein Lauf in einem Endzustand endet
- wenn kein Lauf hängen bleibt
> Nichtdeterminismus „rät“ richtig: Ein akzeptierender Lauf genügt.
? Welche Paare markiert das Tabellenverfahren zur Minimierung zuerst?
+ alle Paare aus einem End- und einem Nicht-Endzustand
- alle Paare mit gleichen Übergängen
- alle unerreichbaren Zustände
- Paare von Endzuständen
> Sie unterscheidet schon das leere Wort $\varepsilon$. Danach markiert man Paare, die ein Zeichen auf ein markiertes Paar führt.

## gds-8
? Welche Sprache ist **nicht** regulär?
+ $\{a^n b^n : n \ge 0\}$
- $(0+1)^*01$
- alle Wörter gerader Länge über $\{0,1\}$
- alle Wörter über $\{0,1\}$, die $11$ enthalten
> Pumping-Lemma: Bei $a^n b^n$ liegt $y$ ganz im $a$-Teil, Abpumpen zerstört das Gleichgewicht.
? Wer wählt im Pumping-Lemma-Beweis was?
+ Du wählst das Wort $w$ und $k$; die Zerlegung $xyz$ musst du für **jede** zulässige Wahl widerlegen.
- Du wählst die Zerlegung $xyz$.
- Du wählst $n$.
- Du wählst $w$, $n$ und die Zerlegung.
> Quantorenstruktur $\exists n\,\forall w\,\exists xyz\,\forall k$. Im Widerspruchsbeweis negiert man sie.
? Welchen Typ hat die Grammatik $S \to aSb \mid \varepsilon$?
+ Typ 2 (kontextfrei), aber keine Typ-3-Sprache
- Typ 3
- Typ 1, aber nicht Typ 2
- Typ 0, aber nicht Typ 1
> Linke Seiten sind einzelne Variablen. Die erzeugte Sprache $\{a^nb^n\}$ ist nicht regulär.
? Welcher reguläre Ausdruck beschreibt alle Wörter gerader Länge über $\{0,1\}$?
+ $((0+1)(0+1))^*$
- $(0+1)^*(0+1)^*$
- $(00+11)^*$
- $(0+1)^{2}$
> Je zwei beliebige Zeichen, beliebig oft. $(00+11)^*$ verpasst z. B. $01$.
? Unter welchen Operationen sind reguläre Sprachen abgeschlossen?
+ Vereinigung, Schnitt, Komplement, Konkatenation und Stern
- nur Vereinigung und Stern
- nicht unter Komplement
- nicht unter Schnitt
> Komplement: im DEA End- und Nicht-Endzustände tauschen. Schnitt: Produktautomat.

## gds-9
? Wann ist eine Transition $t$ in der Markierung $M$ aktiviert?
+ wenn $M(p) \ge W(p,t)$ für alle Vorstellen $p$
- wenn alle Nachstellen leer sind
- wenn mindestens eine Vorstelle eine Marke hat
- wenn $M(p) \ge W(t,p)$ für alle Nachstellen $p$
> Schaltregel: Jede Vorstelle muss genug Marken für das Kantengewicht haben. Nachstellen spielen keine Rolle (ohne Kapazitäten).
? Wie ist der Eintrag $C_{p,t}$ der Inzidenzmatrix definiert?
+ $W(t,p) - W(p,t)$
- $W(p,t) - W(t,p)$
- $W(p,t) + W(t,p)$
- $1$, falls $p$ Vorstelle von $t$ ist
> Was $t$ auf $p$ legt, minus was $t$ von $p$ nimmt. So gilt $M' = M + C e_t$.
? Was folgt aus $y^T C = 0$?
+ $y^T M = y^T M_0$ für alle erreichbaren Markierungen $M$
- Das Netz ist lebendig.
- Das Netz ist verklemmungsfrei.
- Jede Markierung $M$ mit $y^T M = y^T M_0$ ist erreichbar.
> S-Invariante: $y^T M = y^T(M_0 + Cx) = y^T M_0$. Die Umkehrung (letzte Option) gilt nicht.
? Die Zustandsgleichung $M = M_0 + Cx$ hat eine Lösung $x \ge 0$. Was folgt daraus?
+ Nichts Sicheres: Die Bedingung ist notwendig, aber nicht hinreichend für Erreichbarkeit.
- $M$ ist erreichbar.
- $M$ ist nicht erreichbar.
- Das Netz ist beschränkt.
> Eine Lösung sagt, wie oft jede Transition schalten müsste, aber nicht, ob es eine Reihenfolge gibt, in der jede dabei aktiviert ist.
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
