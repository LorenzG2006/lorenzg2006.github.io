/* Feste Quizfragen Analysis. Format: "## kapitel-id", "? Frage", "+ richtig", "- falsch", "> Begründung". Formeln in $…$. */
(function () {
  const RAW = String.raw`
## ana-1
? Was ist $\sup M$ und $\max M$ für $M = \{1 - \tfrac1n : n \ge 1\}$?
+ $\sup M = 1$, ein Maximum existiert nicht
- $\sup M = \max M = 1$
- $\sup M = 1$, $\max M = \tfrac12$
- $M$ ist nicht nach oben beschränkt
> Alle Elemente sind kleiner als $1$, und mit Archimedes kommt man $1$ beliebig nahe. Weil $1 \notin M$, gibt es kein Maximum.
? Welche Eigenschaft unterscheidet $\mathbb R$ von $\mathbb Q$?
+ Jede nichtleere, nach oben beschränkte Teilmenge hat ein Supremum.
- Es gibt zu jedem Element ein additives Inverses.
- Die Anordnung ist mit der Addition verträglich.
- Zwischen zwei Zahlen liegt immer eine weitere Zahl.
> Körper- und Anordnungsaxiome sowie die Dichtheit gelten auch in $\mathbb Q$. Erst die Vollständigkeit fehlt dort, z. B. für $\{x \in \mathbb Q : x^2 < 2\}$.
? Wie viele komplexe Lösungen hat $z^4 = -16$, und welchen Betrag haben sie?
+ vier Lösungen, alle mit Betrag $2$
- zwei Lösungen, $\pm 2i$
- keine, weil $-16 < 0$
- vier Lösungen, alle mit Betrag $4$
> $z^n = w$ hat für $w \ne 0$ genau $n$ Lösungen auf dem Kreis mit Radius $\sqrt[n]{\lvert w\rvert} = \sqrt[4]{16} = 2$. Die Winkel sind $\pi/4 + k\pi/2$; $\pm 2i$ erfüllen $z^4 = 16$.
? Was ist $\dfrac{1+i}{1-i}$?
+ $i$
- $1$
- $-i$
- $\tfrac12 + \tfrac12 i$
> Mit $1 + i$ erweitern: $\dfrac{(1+i)^2}{(1-i)(1+i)} = \dfrac{2i}{2} = i$.
? Ein Gleitkommasystem hat Basis $b$ und $p$ Mantissenstellen. Welche Schranke gilt für den relativen Rundungsfehler bei Rundung zur nächsten Zahl im normalisierten Bereich?
+ $\tfrac12 b^{1-p}$
- $b^{-p}$ als absoluter Fehler für alle $x$
- $\tfrac12 b^{p-1}$
- $0$, weil gerundete Zahlen exakt sind
> Benachbarte normalisierte Zahlen haben relativ höchstens den Abstand $b^{1-p}$, Runden zur nächsten halbiert das. Für IEEE Double ist das $2^{-53}$.

## ana-2
? Welche Aussage ist die korrekte Definition von $a_n \to a$?
+ $\forall \varepsilon > 0\ \exists N\ \forall n \ge N: \lvert a_n - a\rvert < \varepsilon$
- $\exists N\ \forall \varepsilon > 0\ \forall n \ge N: \lvert a_n - a\rvert < \varepsilon$
- $\forall \varepsilon > 0\ \forall N\ \exists n \ge N: \lvert a_n - a\rvert < \varepsilon$
- $\exists \varepsilon > 0\ \exists N\ \forall n \ge N: \lvert a_n - a\rvert < \varepsilon$
> $N$ darf von $\varepsilon$ abhängen, deshalb steht $\forall \varepsilon$ vorne. Die dritte Aussage beschreibt einen Häufungspunkt, die zweite erzwingt $a_n = a$ ab $N$.
? Welche Folge ist beschränkt, aber divergent?
+ $(-1)^n$
- $\tfrac1n$
- $n$
- $\left(1 + \tfrac1n\right)^n$
> $(-1)^n$ hat die Häufungspunkte $\pm 1$. $\tfrac1n \to 0$ und $(1 + \tfrac1n)^n \to e$ konvergieren, $n$ ist unbeschränkt.
? Was liefert das Monotoniekriterium?
+ Jede monoton wachsende, nach oben beschränkte Folge konvergiert.
- Jede beschränkte Folge konvergiert.
- Jede konvergente Folge ist monoton.
- Jede monoton wachsende Folge konvergiert.
> Monotonie und Beschränktheit zusammen reichen, der Grenzwert ist das Supremum. $(-1)^n$ ist beschränkt und divergent, $\tfrac{(-1)^n}{n}$ konvergent und nicht monoton, $n$ wachsend und divergent.
? Gegen welchen Wert konvergiert $\dfrac{3n^2 - n}{5n^2 + 2}$?
+ $\tfrac35$
- $0$
- $\tfrac32$
- Die Folge divergiert.
> Durch $n^2$ kürzen: $\dfrac{3 - 1/n}{5 + 2/n^2} \to \dfrac35$. Gleicher Grad in Zähler und Nenner ergibt den Quotienten der Leitkoeffizienten.
? $a_1 = 1$, $a_{n+1} = \sqrt{2 + a_n}$. Welche Begründung zeigt korrekt, dass der Grenzwert $2$ ist?
+ $a_n < 2$ und $(a_n)$ wachsend per Induktion, also konvergent; der Grenzwert löst $a = \sqrt{2+a}$ und ist positiv.
- Die Fixpunktgleichung $a = \sqrt{2+a}$ hat die Lösung $2$, das genügt.
- $a_{n+1} - a_n \to 0$, also konvergiert die Folge gegen $2$.
- Die Folge ist beschränkt, also konvergiert sie nach Bolzano–Weierstraß gegen $2$.
> Die Fixpunktgleichung sagt nur, was der Grenzwert sein muss, falls er existiert. $a_{n+1} - a_n \to 0$ reicht nicht, und Bolzano–Weierstraß liefert nur eine konvergente Teilfolge.

## ana-3
? Was folgt aus $a_k \to 0$ für die Reihe $\sum a_k$?
+ Nichts über Konvergenz, z. B. divergiert $\sum \tfrac1k$.
- Die Reihe konvergiert.
- Die Reihe konvergiert absolut.
- Die Reihe divergiert.
> Das Nullfolgenkriterium ist nur notwendig. $\sum \tfrac1k$ divergiert, $\sum \tfrac{1}{k^2}$ konvergiert, beide mit Nullfolge.
? Für welche $\alpha$ konvergiert $\sum_{k \ge 1} \tfrac{1}{k^\alpha}$?
+ genau für $\alpha > 1$
- genau für $\alpha \ge 1$
- genau für $\alpha > 0$
- für alle $\alpha$, weil die Glieder gegen $0$ gehen
> $\alpha = 1$ ist die harmonische Reihe und divergiert. Für $\alpha > 1$ folgt Konvergenz aus dem Integralkriterium.
? Das Quotientenkriterium liefert für eine Reihe $\lim \lvert a_{k+1}/a_k\rvert = 1$. Was folgt?
+ keine Aussage
- Die Reihe konvergiert.
- Die Reihe divergiert.
- Die Reihe konvergiert bedingt.
> $\sum \tfrac1k$ und $\sum \tfrac{1}{k^2}$ haben beide den Grenzwert $1$, die erste divergiert, die zweite konvergiert.
? Welchen Konvergenzbereich hat $\sum_{k \ge 1} \dfrac{x^k}{k\,3^k}$?
+ $[-3, 3)$
- $(-3, 3)$
- $[-3, 3]$
- $(-\tfrac13, \tfrac13)$
> $R = 3$. Bei $x = 3$ entsteht die harmonische Reihe (divergent), bei $x = -3$ die alternierende harmonische Reihe (konvergent nach Leibniz).
? Was verlangt das Leibniz-Kriterium für $\sum (-1)^{k+1} a_k$?
+ $(a_k)$ ist eine monoton fallende Nullfolge.
- $(a_k)$ ist eine Nullfolge, Monotonie ist egal.
- $\sum a_k$ konvergiert.
- $\lim \lvert a_{k+1}/a_k\rvert < 1$.
> Ohne Monotonie kann die alternierende Reihe divergieren. Konvergenz von $\sum a_k$ wäre absolute Konvergenz, das ist viel stärker als nötig.

## ana-4
? Wie zeigt man am einfachsten, dass $f$ in $x_0$ unstetig ist?
+ eine Folge $x_n \to x_0$ angeben, für die $f(x_n) \not\to f(x_0)$
- zeigen, dass $f(x_0)$ nicht definiert ist
- eine Folge $x_n \to x_0$ angeben, für die $f(x_n) \to f(x_0)$
- zeigen, dass $f$ nicht differenzierbar ist
> Folgenstetigkeit verlangt die Konvergenz für alle Folgen; ein Gegenbeispiel genügt. Eine Stelle außerhalb des Definitionsbereichs ist keine Unstetigkeitsstelle, und nicht differenzierbare Funktionen wie $\lvert x\rvert$ können stetig sein.
? $f$ ist stetig auf $[1, 2]$, $f(1) = -1$, $f(2) = 5$. Was folgt sicher?
+ $f$ hat mindestens eine Nullstelle in $(1, 2)$.
- $f$ hat genau eine Nullstelle in $(1, 2)$.
- $f$ ist streng wachsend.
- $f(1.5) = 2$
> Der Zwischenwertsatz garantiert Existenz, nicht Eindeutigkeit. Über Monotonie oder einzelne Werte sagt er nichts.
? Wie viele Bisektionsschritte braucht man auf $[1, 2]$, um die Nullstelle auf eine Intervallbreite unter $10^{-6}$ einzuschließen?
+ $20$
- $6$
- $10$
- $1000000$
> Nach $n$ Schritten ist die Breite $2^{-n}$. $2^{19} \approx 5.2 \cdot 10^5$ reicht nicht, $2^{20} \approx 1.05 \cdot 10^6$ reicht.
? Welche Funktion nimmt auf ihrem Definitionsbereich sicher ein Maximum an?
+ $f(x) = x^2$ auf $[-1, 3]$
- $f(x) = x^2$ auf $(-1, 3)$
- $f(x) = 1/x$ auf $(0, 1]$
- $f(x) = x$ auf $[0, \infty)$
> Stetig auf abgeschlossenem, beschränktem Intervall: Satz vom Maximum. Auf $(-1, 3)$ ist $\sup = 9$, wird aber nicht angenommen; $1/x$ und $x$ sind unbeschränkt.
? Was ist $\arcsin(\sin 3)$?
+ $\pi - 3$
- $3$
- $3 - \pi$
- $0$
> $\arcsin$ liefert Werte in $[-\pi/2, \pi/2]$. Wegen $\sin 3 = \sin(\pi - 3)$ und $\pi - 3 \approx 0.14$ in diesem Intervall ist das Ergebnis $\pi - 3$.

## ana-5
? Was ist die Ableitung von $x^x$ für $x > 0$?
+ $x^x(\ln x + 1)$
- $x \cdot x^{x-1}$
- $x^x \ln x$
- $x^{x-1}$
> $x^x = e^{x\ln x}$, Kettenregel und Produktregel: $e^{x\ln x}(\ln x + 1)$. Weder Potenz- noch Exponentialregel passen allein, weil Basis und Exponent variabel sind.
? Was besagt der Mittelwertsatz für $f$ stetig auf $[a,b]$, differenzierbar auf $(a,b)$?
+ Es gibt $\xi \in (a,b)$ mit $f'(\xi) = \dfrac{f(b)-f(a)}{b-a}$.
- Es gibt $\xi \in (a,b)$ mit $f'(\xi) = 0$.
- Es gibt $\xi \in (a,b)$ mit $f(\xi) = \dfrac{f(a)+f(b)}{2}$.
- Für alle $\xi \in (a,b)$ gilt $f'(\xi) = \dfrac{f(b)-f(a)}{b-a}$.
> Irgendwo ist die Tangente parallel zur Sekante. $f'(\xi) = 0$ ist der Satz von Rolle und braucht $f(a) = f(b)$.
? Was ist $\lim_{x \to 0} \dfrac{e^x - 1 - x}{x^2}$?
+ $\tfrac12$
- $0$
- $1$
- Der Grenzwert existiert nicht.
> Zweimal L'Hospital: $\dfrac{e^x - 1}{2x} \to \dfrac{e^x}{2} \to \dfrac12$. Alternativ Taylor: $e^x - 1 - x = \tfrac{x^2}{2} + \dots$
? $f'(x_0) = 0$ und $f''(x_0) = 0$. Was folgt?
+ keine Aussage über ein Extremum ohne weitere Untersuchung
- $x_0$ ist ein Sattelpunkt.
- $x_0$ ist ein Minimum.
- $f$ ist konstant.
> $x^3$ hat in $0$ kein Extremum, $x^4$ ein Minimum, beide mit $f' = f'' = 0$. Man prüft den Vorzeichenwechsel von $f'$ oder höhere Ableitungen.
? Welche Iterationsvorschrift hat das Newton-Verfahren für $f(x) = 0$?
+ $x_{n+1} = x_n - \dfrac{f(x_n)}{f'(x_n)}$
- $x_{n+1} = x_n - f'(x_n)\,f(x_n)$
- $x_{n+1} = \dfrac{x_n + f(x_n)}{2}$
- $x_{n+1} = x_n + \dfrac{f'(x_n)}{f(x_n)}$
> Nullstelle der Tangente $f(x_n) + f'(x_n)(x - x_n) = 0$. Nahe einer einfachen Nullstelle konvergiert das quadratisch.

## ana-6
? Wie lautet das Lagrange-Restglied $R_n(x)$ des Taylorpolynoms um $x_0$?
+ $\dfrac{f^{(n+1)}(\xi)}{(n+1)!}(x - x_0)^{n+1}$ mit $\xi$ zwischen $x_0$ und $x$
- $\dfrac{f^{(n)}(\xi)}{n!}(x - x_0)^{n}$ mit $\xi$ zwischen $x_0$ und $x$
- $\dfrac{f^{(n+1)}(x_0)}{(n+1)!}(x - x_0)^{n+1}$
- $\dfrac{f^{(n+1)}(\xi)}{n!}(x - x_0)^{n}$ mit $\xi$ zwischen $x_0$ und $x$
> Das Restglied ist das nächste Taylorglied, ausgewertet an einer unbekannten Zwischenstelle $\xi$. Mit $f^{(n+1)}(x_0)$ wäre es nur eine Näherung.
? Wie viele Glieder $\sum_{k=0}^{n} \tfrac{1}{k!}$ braucht man laut Restgliedschranke $R_n(1) < \tfrac{3}{(n+1)!}$, damit der Fehler für $e$ unter $10^{-6}$ liegt?
+ $n = 9$
- $n = 6$
- $n = 5$
- $n = 20$
> Gesucht $(n+1)! > 3 \cdot 10^6$. $9! = 362880$ ist zu klein, $10! = 3628800$ reicht, also $n + 1 = 10$.
? Was ist das Taylorpolynom 2. Grades von $\sqrt{1+x}$ um $0$?
+ $1 + \tfrac{x}{2} - \tfrac{x^2}{8}$
- $1 + \tfrac{x}{2} + \tfrac{x^2}{8}$
- $1 + \tfrac{x}{2} - \tfrac{x^2}{4}$
- $1 + x - \tfrac{x^2}{2}$
> $f'(0) = \tfrac12$, $f''(0) = -\tfrac14$, und der Koeffizient ist $f''(0)/2! = -\tfrac18$.
? Was ist $\lim_{x \to 0} \dfrac{x - \sin x}{x^3}$?
+ $\tfrac16$
- $0$
- $1$
- $-\tfrac16$
> $\sin x = x - \tfrac{x^3}{6} + \dots$, also $x - \sin x = \tfrac{x^3}{6} - \dots$
? Für welche $x$ stellt die Reihe $x - \tfrac{x^2}{2} + \tfrac{x^3}{3} - \dots$ die Funktion $\ln(1+x)$ dar?
+ $-1 < x \le 1$
- alle $x \in \mathbb R$
- $\lvert x\rvert < 1$ und zusätzlich $x = -1$
- $x > -1$
> Konvergenzradius $1$. Bei $x = 1$ alternierende harmonische Reihe (konvergent, Wert $\ln 2$), bei $x = -1$ negative harmonische Reihe (divergent). Für $x > 1$ divergiert die Reihe, obwohl $\ln(1+x)$ definiert ist.

## ana-7
? Was sagt der erste Teil des Hauptsatzes für stetiges $f$?
+ $F(x) = \int_a^x f(t)\,dt$ ist differenzierbar mit $F' = f$.
- Jede integrierbare Funktion ist differenzierbar.
- $\int_a^b f'(x)\,dx = f(a) - f(b)$
- $F(x) = \int_a^x f(t)\,dt$ ist stetig, aber im Allgemeinen nicht differenzierbar.
> Beweis über den Mittelwertsatz der Integralrechnung: $\tfrac1h\int_x^{x+h} f = f(\xi_h) \to f(x)$. Das Vorzeichen in der dritten Option ist vertauscht.
? Was ist $\int x e^x\,dx$?
+ $(x - 1)e^x + C$
- $x e^x + C$
- $\tfrac{x^2}{2}e^x + C$
- $(x + 1)e^x + C$
> Partiell mit $v = x$, $u' = e^x$: $x e^x - \int e^x\,dx$. Probe: $((x-1)e^x)' = e^x + (x-1)e^x = x e^x$.
? Was ist $\int_0^{\sqrt\pi} x\sin(x^2)\,dx$?
+ $1$
- $2$
- $0$
- $\tfrac12$
> $u = x^2$, $du = 2x\,dx$, neue Grenzen $0$ und $\pi$: $\tfrac12\int_0^\pi \sin u\,du = \tfrac12 \cdot 2 = 1$.
? Für welche $\alpha$ konvergiert $\int_0^1 x^{-\alpha}\,dx$?
+ genau für $\alpha < 1$
- genau für $\alpha > 1$
- genau für $\alpha \le 1$
- für kein $\alpha > 0$
> Stammfunktion $\tfrac{x^{1-\alpha}}{1-\alpha}$, und $\varepsilon^{1-\alpha} \to 0$ genau für $\alpha < 1$. Bei $\infty$ ist es umgekehrt ($\alpha > 1$).
? Wie verhält sich der Fehler der Simpsonregel, wenn man die Schrittweite $h$ halbiert (glattes $f$)?
+ etwa 16-mal kleiner
- etwa 4-mal kleiner
- etwa 2-mal kleiner
- unverändert
> Die Fehlerschranke ist proportional zu $h^4$. Bei der Trapezregel ($h^2$) wäre es etwa 4-mal kleiner.

## ana-8
? Was ist $\dfrac{\partial}{\partial x}(x^2 y)$?
+ $2xy$
- $2xy + x^2$
- $x^2$
- $2x$
> $y$ wird beim partiellen Ableiten nach $x$ wie eine Konstante behandelt.
? In welche Richtung wächst $f$ in einem Punkt am schnellsten?
+ in Richtung $\nabla f$
- in Richtung $-\nabla f$
- senkrecht zu $\nabla f$
- in Richtung der $x$-Achse
> $\partial_v f = \nabla f \cdot v = \lVert \nabla f\rVert\cos\theta$ ist für $\theta = 0$ maximal. Senkrecht dazu verlaufen die Höhenlinien, $-\nabla f$ ist der steilste Abstieg.
? Im kritischen Punkt gilt $\det H > 0$ und $f_{xx} < 0$. Was liegt vor?
+ ein lokales Maximum
- ein lokales Minimum
- ein Sattelpunkt
- keine Aussage möglich
> $H$ ist negativ definit. Bei $f_{xx} > 0$ wäre es ein Minimum, bei $\det H < 0$ ein Sattelpunkt.
? Welche kritischen Punkte hat $f(x,y) = x^3 - 3x + y^2$, und welcher Art sind sie?
+ $(1,0)$ lokales Minimum, $(-1,0)$ Sattelpunkt
- $(1,0)$ Sattelpunkt, $(-1,0)$ lokales Maximum
- $(1,0)$ und $(-1,0)$ sind beide lokale Minima
- nur $(0,0)$, ein Sattelpunkt
> $\nabla f = (3x^2 - 3, 2y)$. $H = \operatorname{diag}(6x, 2)$: bei $x = 1$ positiv definit, bei $x = -1$ indefinit.
? Welches Gleichungssystem liefert die Lagrange-Methode für Extrema von $f$ unter $g = 0$?
+ $\nabla f = \lambda \nabla g$ und $g = 0$
- $\nabla f = 0$ und $g = 0$
- $\nabla f = \lambda \nabla g$ ohne Nebenbedingung
- $\nabla g = 0$ und $f = \lambda$
> Im Extremum unter der Nebenbedingung sind die Gradienten parallel, und der Punkt muss auf der Kurve liegen. $\nabla f = 0$ wäre ein freies Extremum.

## ana-9
? Was ist die Lösung von $y' = xy$, $y(0) = 2$?
+ $y = 2e^{x^2/2}$
- $y = e^{x^2/2} + 1$
- $y = 2e^{x}$
- $y = 2 + \tfrac{x^2}{2}$
> Trennung: $\ln\lvert y\rvert = \tfrac{x^2}{2} + c$, also $y = Ce^{x^2/2}$ und $C = 2$. Die Konstante wirkt als Faktor, nicht als Summand.
? Welche Struktur hat die allgemeine Lösung von $y' + a(x)y = b(x)$?
+ allgemeine homogene Lösung plus eine partikuläre Lösung
- nur die homogene Lösung
- Produkt aus homogener und partikulärer Lösung
- eine partikuläre Lösung, die Konstante entfällt
> Die Differenz zweier Lösungen löst die homogene Gleichung. Also $y = Ce^{-A(x)} + y_p$.
? Was ist die allgemeine Lösung von $y' + 2y = e^x$?
+ $y = \tfrac13 e^x + Ce^{-2x}$
- $y = e^x + Ce^{-2x}$
- $y = \tfrac13 e^x + Ce^{2x}$
- $y = Ce^{-2x}$
> Integrierender Faktor $e^{2x}$: $(e^{2x}y)' = e^{3x}$, also $e^{2x}y = \tfrac13 e^{3x} + C$. Probe: $\tfrac13 e^x + \tfrac23 e^x = e^x$.
? Die charakteristische Gleichung von $y'' + 2y' + 5y = 0$ hat die Nullstellen $-1 \pm 2i$. Was ist die reelle allgemeine Lösung?
+ $e^{-x}(c_1\cos 2x + c_2\sin 2x)$
- $c_1 e^{-x} + c_2 e^{2x}$
- $e^{2x}(c_1\cos x + c_2\sin x)$
- $(c_1 + c_2 x)e^{-x}$
> Bei $\alpha \pm i\beta$ lauten die Lösungen $e^{\alpha x}\cos\beta x$ und $e^{\alpha x}\sin\beta x$, hier $\alpha = -1$, $\beta = 2$.
? $y'' + 3y' + 2y = 0$, $y(0) = 1$, $y'(0) = 0$. Was ist $y$?
+ $2e^{-x} - e^{-2x}$
- $e^{-x}$
- $e^{-x} - e^{-2x}$
- $2e^{x} - e^{2x}$
> $\lambda \in \{-1, -2\}$. Aus $c_1 + c_2 = 1$ und $-c_1 - 2c_2 = 0$ folgt $c_1 = 2$, $c_2 = -1$. $e^{-x}$ verletzt $y'(0) = 0$.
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
