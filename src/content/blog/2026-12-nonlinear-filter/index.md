---
title: 解けない方程式から音が出る
title_en: Sound from Equations That Cannot Be Solved
date: 2026-12-08
tags: DSP, C++, Numerical Analysis
description: SVFのダンピング経路に非線形を入れ、閉じた形で解けないループの方程式をNewton法で解く。
description_en: A nonlinearity is placed in the damping path of an SVF, and the loop equation that has no closed-form solution is solved with Newton's method.
og_image: ./oberheim-dual-manual-8voice-sem-units.jpg
---

<iframe src="https://devhub.c.fun.ac.jp/advent-calendars/119028989787373568/embed" width="100%" height="720" style="border:0" loading="lazy"></iframe>

この記事は、 [FUN Advent Calendar 2026 Part1](https://devhub.c.fun.ac.jp/advent-calendars/119028989787373568) 8日目の記事です。
（公開日大嘘）

## 目次

## はじめに

数式で書けることと、その答えが分かることは同じなのか。
音楽アプリのイコライザで低音を持ち上げるときに動くフィルタ処理も、数式で書くことができる。フィルタには特定の周波数を強調してピークを作るレゾナンスという機能がある。通常このピークは一定だが、入力音量に応じて非一定に変化させることができる。ところが、そのフィルタに少し手を加えただけで、式は書けるのに答えを書き下せなくなる。その原因と数値計算による解法を解説する。

## SVFとTPT

### SVFの構造

![SVFのブロック図](./svf-block.svg)

SVF（ステートバリアブルフィルタ）は、2つの積分器と負帰還ループで構成される回路である。入力段でLPとBPの出力を差し引くことで、入力直後からハイパス（HP）、第1積分器の出力からバンドパス（BP）、第2積分器の出力からローパス（LP）の3つを同時に取り出すことができる。

ここで、BP出力から入力段へ戻すフィードバックの減衰量（ダンピング）が、フィルタのレゾナンスを決定する。ダンピングを弱めるほどカットオフ周波数のピークが鋭く強調され、強めると平坦で滑らかな特性になる。パラメータを独立して制御できるため、シンセサイザー等に多用される。

### TPTによる離散化

連続時間のSVFが持つ回路構造をそのまま保ってデジタル化する手法をTPT（Topology Preserving Transform）と呼ぶ。単に遅延素子を挟む離散化ではアナログ特有の挙動が崩れてしまうため、この手法では積分器の計算に台形則を用いる。台形積分を行うと、積分器の出力はこれまでに蓄積された過去の状態と、今入ってきた現在の入力の二つに分かれる。

ここで問題になるのが現在の入力になる。出力の中に今現在の信号が即座に現れるため、フィードバックループを回した瞬間に、入力が出力を決め、その出力がまた入力を決めるという、相互に依存し合う遅延のない方程式が発生する。

一見するとプログラムの代入順序が定まらず計算できないように思えるが、回路が加算と定数倍だけで構成された線形である限り気にする必要はない。未知数を左辺に移項してまとめるだけで、一発で答えが求まる閉じた形の計算式へと簡単に書き下すことができる。

線形の場合、未知数を中心周波数に対応する正規化係数 $g$、ダンピング係数 $R$、入力サンプル $x$、および前の積分器の状態 $s_1, s_2$ を用いて整理できる。実際、この節で扱うTPTの方程式では、BP出力 $y_{BP}$ は次の式で求まる。

$$
y_{BP} =
\frac{s_1+g(x-s_2)}
{1+g^2+gR}
$$

$s_1$ と $s_2$ は、台形則で積分器の過去の状態を表す定数である。この式からは、現在のサンプルごとに全ての未知数が求まる。例えば $y_{BP}$ を求めた後は、

$$
y_{LP}=s_2+gy_{BP},
\qquad
y_{HP}=x-Ry_{BP}-y_{LP}
$$

と計算できる。つまり「線形解」とは、未知数を含む項を移項してまとめ、$y_{BP}$ を分母付きの陽な式として求められる解を指している。

## ダンピング経路に非線形を入れる

![ダンピング経路に非線形を入れたSVFのブロック図](./svf-block-nonlinear-white.svg)

ダンピング経路、すなわちBP出力を入力段へ戻す経路に、非線形関数 $A$ を挿入する。$A$ には単調増加で、振幅が大きくなるほど傾きが増す関数を用いる。
例えば $A(v) = \sinh v$ がこれにあたる。$\sinh v$ は小さな $v$ に対してはほぼ $v$ に等しいため、小さな信号に対してフィルタは線形のSVFと同じように振る舞う。一方で過大な信号が入ると、$A$ によってダンピングが実質的に強まり、レゾナンスのピークが抑えられる。

この変更によって、ハイパス出力は次のように書き換わる。

$$
y_{HP} = x - R\,A(y_{BP}) - y_{LP}
$$

前節と同じ手順で整理すると、入力 $x$ とBP出力 $y_{BP}$ の関係は、次の陰関数として表される。

$$
f(y_{BP}, x) = (1 + g^2)\,y_{BP} + gR\,A(y_{BP}) - s_1 - g\,(x - s_2) = 0
$$

線形の場合は $A(y_{BP})=y_{BP}$ となる。これを上の式に代入して整理すると、前節の線形解を得る。

$$
y_{BP} =
\frac{s_1+g(x-s_2)}
{1+g^2+gR}
$$


一方で $A$ が入ると、一般には項を移項して $y_{BP}$ を分母付きの式として分離できない。$y_{BP}$ は $f(y_{BP}, x) = 0$ を満たす値として定まるだけになり、一般には閉じた形で書き下すことができない。

### 外からダンピングを動かす方式との違い

ピークを抑えるだけであれば、ループの外で入力のピークやRMSを検出し、それに応じてダンピング係数を変化させる方法も考えられる。しかしこの方法では、検出器の時定数に従ってダンピングが時間的に揺れるため、出力はLFOで変調したような振る舞いになる。また、変化はフィルタ全体に一様にかかるため、周波数特性への効き方も単調になる。

ダンピング経路の内側に非線形を組み込んだ場合、非線形はサンプルごとに信号そのものに作用する。そのため、レゾナンスによって突出した部分だけが潰れ、それ以外の部分はほとんど影響を受けない。検出器や時定数を持たず、ループの構造そのものがこの働きを担うため、制御が離散的に切り替わるような感触も生じにくい。

![周波数応答](./freq_response.png)
![トランジェント](./transient.png)

## Newton法で解く

### Newton法とQuake III

Newton法は、方程式 $f(x)=0$ の根を数値的に求める反復法である。現在の近似値 $x_n$ で曲線 $y=f(x)$ の接線を引き、その接線と横軸の交点を次の近似値 $x_{n+1}=x_n-f(x_n)/f'(x_n)$ として真の解へ近づく。解の近傍では誤差が2乗で急減する2次収束を示すため、適切な初期値があれば少ない反復で高精度に達する。


この特性を活かしたのがQuake IIIの高速逆平方根である。求める逆平方根 $y=1/\sqrt{x}$ を方程式 $1/y^2-x=0$ の根と捉え、ビット演算で真値に近い初期値を作り、Newton法を1回だけ適用して乗減算のみで実用精度を得ている。

```c
float Q_rsqrt(const float number) noexcept {
    long i;
    float x2, y;
    const float threehalfs = 1.5F;

    x2 = number * 0.5F;
    y  = number;
    i  = *(long *)&y;
    i  = 0x5f3759df - (i >> 1);           // よい初期値を作る
    y  = *(float *)&i;
    y  = y * (threehalfs - (x2 * y * y)); // Newton法を1回適用

    return y;
}
```

今回のフィルターの場合、初期値は線形解を選択することが、よい初期値を作ることに当たる。

### Jacobianで解く

このフィルタの現在の出力を求めるため、$y_{BP}$ と $y_{LP}$ を未知数とした連立方程式を立て、ヤコビ行列（Jacobian）を用いたNewton法で同時に解く。

台形則による積分器の関係 $y_{BP} = s_1 + g\,y_{HP}$、$y_{LP} = s_2 + g\,y_{BP}$ に、非線形を含むハイパス出力 $y_{HP} = x - R\,A(y_{BP}) - y_{LP}$ を代入して整理すると、解くべき方程式 $\mathbf{F}(y_{BP}, y_{LP}) = \mathbf{0}$ は次の2式となる。

$$
F_1(y_{BP}, y_{LP}) = y_{BP} + gR\,A(y_{BP}) + g\,y_{LP} - s_1 - g x = 0
$$

$$
F_2(y_{BP}, y_{LP}) = -g\,y_{BP} + y_{LP} - s_2 = 0
$$

多変数Newton法では、$\mathbf{y} = (y_{BP}, y_{LP})^\top$ として、ヤコビ行列 $J$ を用いた以下の反復を行う。

$$
\mathbf{y}_{n+1} = \mathbf{y}_n - J(\mathbf{y}_n)^{-1}\,\mathbf{F}(\mathbf{y}_n), \qquad
J =
\begin{pmatrix}
1 + gR\,A'(y_{BP}) & g \\
-g & 1
\end{pmatrix}
$$

ここで $J$ の行列式を計算すると $\det J = 1 + g^2 + gR\,A'(y_{BP})$ となる。$A$ は単調増加であるため $A'(y_{BP}) \ge 0$（たとえば $\sinh$ であれば $\cosh y_{BP} \ge 1$）となり、$g > 0,\ R \ge 0$ のもとで常に $\det J > 1$ が成り立つ。したがって $J$ が特異になって逆行列が求められなくなることはない。

初期値 $\mathbf{y}_0$ には、次の線形解を与える。

$$
\begin{aligned}
y_{BP}^{(0)} &= \frac{s_1 + g(x - s_2)}{1 + g^2 + gR}, \\
y_{LP}^{(0)} &= s_2 + g\,y_{BP}^{(0)}
\end{aligned}
$$

小信号では初期値そのものが真の解に近く、Quake IIIの例と同様にわずかな反復回数で十分な精度に収束する。解が求まった後は、台形則の状態変数を次のように更新して次のサンプルへ進む。

$$
s_1 \leftarrow 2y_{BP} - s_1, \qquad s_2 \leftarrow 2y_{LP} - s_2
$$

**今回の場合はヤコビ行列 $J$の2行目2列目が$1$であるため、そのまま$y_{BP}$ から $y_{LP}$ を線形計算で求めてしまった方が楽ではある。**
（下記の実装例はヤコビ行列を使ったもの）

```cpp
#include <cmath>
#include <numbers>

class NonlinearSvf {
public:
    struct Output { //出力をまとめた構造体
        double lp;
        double bp;
        double hp;
    };

    void setParameters(double cutoffHz, double sampleRate, double damping) noexcept {
        g = std::tan(std::numbers::pi * cutoffHz / sampleRate); //台形積分法特有のプリワーピング
        R = damping;
    }

    void reset() noexcept {
        s1 = 0.0;
        s2 = 0.0;
    }

    Output process(double x) noexcept {
        double yBP = (s1 + g * (x - s2)) / (1.0 + g * g + g * R);
        double yLP = s2 + g * yBP;

        for (int i = 0; i < kMaxIterations; ++i) { //ヤコビ行列の行列演算
            const double F1 = yBP + g * R * A(yBP) + g * yLP - s1 - g * x;
            const double F2 = -g * yBP + yLP - s2;

            const double a = 1.0 + g * R * dA(yBP);
            const double det = a + g * g;
            const double dBP = (F1 - g * F2) / det;
            const double dLP = (g * F1 + a * F2) / det;

            yBP -= dBP;
            yLP -= dLP;

            if (std::abs(dBP) <= kTolerance * (1.0 + std::abs(yBP)) && //収束判定
                std::abs(dLP) <= kTolerance * (1.0 + std::abs(yLP))) {
                break;
            }
        }

        const double yHP = x - R * A(yBP) - yLP;

        s1 = 2.0 * yBP - s1; //フィルタ
        s2 = 2.0 * yLP - s2;

        return {yLP, yBP, yHP};
    }

private:
    static double A(double v) noexcept { return std::sinh(v); }
    static double dA(double v) noexcept { return std::cosh(v); }

    static constexpr int kMaxIterations = 50;
    static constexpr double kTolerance = 1e-12;

    double g = 0.0;
    double R = 0.0;
    double s1 = 0.0;
    double s2 = 0.0;
};
```

## 結果

入力レベルを変えてフィルタの応答を比較すると、非線形の効き方が現れる。小信号を入力した場合は $A(v) \approx v$ とみなせるため、周波数特性・時間波形ともに線形SVFとほぼ一致する。

![小信号では線形SVFとほぼ一致する周波数特性とステップ応答](./result_small_signal.png)

一方、入力レベルを上げていくと、振幅の増加に伴って実質的なダンピングが強まり、カットオフ周波数付近のレゾナンスピークが滑らかに抑え込まれる。

![入力レベルに応じた周波数特性とレゾナンスピークの変化](./result_peak_vs_level.png)

時間波形で観察すると、急峻な立ち上がりに対するリンギングの振幅が頭打ちになる様子が確認できる。また、非線形関数 $A$ は奇関数であるため、大入力時のスペクトルには元の信号に加えて奇数次の高調波成分が現れる。

![大入力時に現れる奇数次高調波のスペクトル](./result_spectrum.png)

## おわりに

電子回路シミュレータであるSPICEも、コンデンサやインダクタを台形則などの数値積分で離散化し、ダイオードやトランジスタといった非線形素子を含む連立方程式をNewton法とヤコビ行列で解くことで波形を計算している。今回TPTとNewton法で行った処理は、まさに回路シミュレーションと同じ枠組みをフィルタ1段分の最小構成で実装したものと言える。

このように「複雑な微分方程式を数値積分で離散化し、現れた非線形方程式をNewton法で解く」というアプローチは、実は他の多くの分野でも強力な武器になっている。そのままでは計算が発散してしまいやすい問題（硬い微分方程式）や、手計算では解けない複雑な挙動を扱う分野では、この枠組みが標準的に使われている。

* **ロボット工学（ロボティクス）：** 多関節ロボットの手先を目標座標に合わせる「逆運動学」や、摩擦・接触を伴う歩行制御・軌道生成では、三角関数や拘束条件が複雑に絡み合う連立方程式を、ヤコビ行列とNewton法ベースの手法で高速に解いている。
* **CG・物理シミュレーション：** ゲームや映画で布（クロス）や筋肉の動きをリアルに計算する際、陰解法とNewton法を組み合わせることで、激しい動きでも計算が破綻（爆発）しない安定したシミュレーションを実現している。
* **化学反応や宇宙工学：** 変化のスピードが桁違いに異なる現象が混在する化学反応の解析や、ロケットの軌道制御といった精密さが求められる領域でも、高い安定性と収束速度を持つこの手法が欠かせない。

今回扱ったわずかフィルタ計算には、回路からロボット、物理現象の再現までを受け持つ、数値計算の面白さがある。

## 参考資料・画像クレジット

- Vadim Zavalishin, [The Art of VA Filter Design](https://www.native-instruments.com/fileadmin/ni_media/downloads/pdf/VAFilterDesign_2.1.2.pdf)
- ジャケット画像: Kevin Spencer / [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Oberheim_Dual_Manual_8Voice_SEM_units.jpg) / [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)。ブログ一覧のサムネイルでは切り抜き、OG画像では縮小しています。