---
title: "C++ STL"
date: "2026-10-08"
slug: "cpp-stl"
tags:
  - C
# 可选：code / cs / ai / vlog / talk / web / network / timeline
card: code
excerpt: "用一张成绩单学会选择容器、遍历区间、排序、二分查找和去重，附 C++17 代码与练习。"
draft: false
---

# C++ STL

老师给了你一张成绩单，按学号依次记录了三个人的分数，分别是 `90, 80, 90`。

1. 2 号同学考了多少分？
2. 从低到高输出所有成绩，两个 90 都要保留。
3. 有多少人考了 90 分？

如果你先把数组排好序，再用 `a[1]` 回答第一问，就会把 2 号同学的成绩从 80 分改成 90 分。原来的数据一个没少，丢掉的是**分数和学号的对应关系**。

先来看一份能直接运行的代码。

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main(){
    vector<int> a = {90, 80, 90};
    cout << a[1] << '\n';

    vector<int> b = a;
    sort(b.begin(), b.end());
    for(int x : b) cout << x << ' ';
    cout << '\n';

    cout << count(a.begin(), a.end(), 90) << '\n';
    return 0;
}
```

输出为

```text
80
80 90 90
2
```

这里的 `b` 是 `a` 的一份副本。给 `b` 排序之后，随时都能回到 `a` 里按学号查成绩。如果题目只要求排序输出，直接排 `a` 就能省下这份空间。

## 1. STL 是什么？

STL 是 Standard Template Library 的缩写，中文叫标准模板库。常见的教材把它分成六大组件，分别是容器、算法、迭代器、仿函数、适配器和分配器。本文只讲前三个，用 C++17 编译就能运行文中的所有程序。

把刚才这行代码拆开看，就能找到它们各自负责的事。

```cpp
sort(b.begin(), b.end());
```

- **容器**负责存数据。`vector<int>` 表示一个存放 `int` 的动态数组，`b` 就是这个数组的名字。
- **算法**负责处理数据。这里用 `sort` 排序，前面还用到了统计出现次数的 `count`。
- **迭代器**告诉算法要处理哪一段。`b.begin()` 指向第一个元素，`b.end()` 指向最后一个元素的后一个位置。

如果你用过普通数组的 `sort(a, a + n)`，这两种写法其实是一个道理。普通数组用指针标出范围，`vector` 则提供了现成的 `begin()` 和 `end()`。

## 2. 容器

做题时，我一般先想一个问题，**存好数据以后，接下来要对它做什么？**

按学号查成绩，可以用 `vector`。只想知道出现过哪些分数，可以用 `set` 去重。想知道每个分数有多少人，可以用 `map` 把分数和人数对应起来。

按 C++17 的容器库分类，下面会用到 5 种序列容器、4 种有序关联容器和 4 种无序关联容器。栈、队列和优先队列也放在这一节里对照。下文用 `n` 表示元素个数。

### 2.1 序列容器

序列容器按位置组织元素。可以把 90 放在 80 前面，也可以反过来放，容器不会自动给你排序。

| 容器 | 特点 | 什么时候用 |
| --- | --- | --- |
| `array<T, N>` | 长度固定为 N，元素连续存放 | 长度在编译时已知，比如一周七天的气温 |
| `vector<T>` | 动态数组，尾部追加均摊 O(1) | 边读边存，之后按下标访问或排序 |
| `deque<T>` | 双端队列，两端插入、删除单个元素都是 O(1) | 两头都要进出，比如维护滑动窗口 |
| `list<T>` | 双向链表，可以往前、往后走 | 已经知道位置，要频繁插入、删除 |
| `forward_list<T>` | 单向链表，只能往后走 | 已知前一个节点，用 `insert_after`、`erase_after` 操作它后面的节点 |

前三种都能用 `a[i]` 在 O(1) 时间内访问元素。两种链表都不能用下标。链表在已知操作位置时插入、删除一个元素只要 O(1)，但从头找这个位置可能要 O(n)。同样，`deque` 两端操作快，在中间插入或删除仍可能要 O(n)。

### 2.2 先学会用 vector

刚开始做题，遇到需要存一串数据的情况，可以先试试 `vector`。它和普通数组一样从 0 开始编号，还能在运行时改变长度。

```cpp
#include <iostream>
#include <vector>
using namespace std;

int main(){
    vector<int> a;
    a.push_back(90);
    a.push_back(80);
    a.push_back(90);

    cout << a.size() << '\n';  // 3
    cout << a[1] << '\n';      // 80
    a.pop_back();
    cout << a.back() << '\n';  // 80
    return 0;
}
```

`push_back(x)` 在末尾追加一个元素，`pop_back()` 删掉最后一个元素。`front()` 和 `back()` 分别取首尾元素。取首尾元素或删除末尾元素前，都要确保容器非空。

下面三种写法很容易混淆。

| 写法 | 此时的内容 |
| --- | --- |
| `vector<int> a(3);` | 三个 0 |
| `vector<int> a(3, 90);` | 三个 90 |
| `vector<int> a{3, 90};` | 两个数，3 和 90 |

如果题目给了人数 `n`，想用 `cin >> a[i]` 逐个读入，就先写 `vector<int> a(n);`。如果只写了 `vector<int> a;`，此时连 `a[0]` 都不存在。

同理，`a.reserve(n)` 只预留空间，`a.size()` 不变。想把元素个数改成 `n`，用的是 `a.resize(n)`。下标越界时，`a[i]` 不保证报错，调试时可以用会检查范围的 `a.at(i)`。

### 2.3 有序关联容器和无序关联容器

选这 8 种容器时，先想两个问题。只存键，还是要给键配一个值？同一个键能不能存多条记录？

- 名字里有 `set` 的只存键，有 `map` 的存键值对。
- 带 `multi` 的允许重复键，不带的要求键唯一。
- 加上 `unordered_` 前缀，就得到对应的无序版本。

| 按键有序 | 不保证顺序 |
| --- | --- |
| `set` | `unordered_set` |
| `multiset` | `unordered_multiset` |
| `map` | `unordered_map` |
| `multimap` | `unordered_multimap` |

比如把成绩作为键，四种有序容器存出来的结果就很直观。

- `set<int>` 存出现过的分数，遍历得到 `80, 90`。
- `multiset<int>` 存每一次成绩，遍历得到 `80, 90, 90`。
- `map<int, int>` 存「分数 → 人数」，统计后得到 `80 → 1, 90 → 2`。
- `multimap<int, string>` 存「分数 → 姓名」，可以同时保留 `90 → 小明` 和 `90 → 小红`。

**`map` 限制的是键，值可以重复。** 比如两个人都考了 90，用姓名作键时，`map<string, int>` 就能分别记录他们的成绩。反过来用分数作键，如果还要把每个人单独存一条，就可以用 `multimap`。

```cpp
#include <iostream>
#include <map>
#include <string>
using namespace std;

int main(){
    multimap<int, string> students = {{90, "小明"}, {80, "小李"}, {90, "小红"}};
    map<int, int> cnt;
    for(const auto &p : students) cnt[p.first]++;

    cout << cnt.at(90) << '\n';  // 2
    auto [first, last] = students.equal_range(90);
    for(auto it = first; it != last; it++) cout << it -> second << '\n';
    return 0;
}
```

这里的 `p.first` 是分数，`cnt[p.first]++` 就是给这个分数的人数加一。第一次遇到 90 时，`cnt[90]` 会插入一个初值为 0 的整数，再执行自增。如果只想查某个分数有没有出现，用 `find` 就能避免插入新键。`multimap` 没有 `operator[]`，用 `equal_range(90)` 可以一次拿到所有 90 分记录所在的区间。C++17 的 `auto [first, last]` 把返回的两个位置分别命名为 `first` 和 `last`，下一节会讲怎么遍历这样的区间。

选头文件时，`set` 和 `multiset` 都用 `<set>`，`map` 和 `multimap` 都用 `<map>`。无序版本分别对应 `<unordered_set>` 和 `<unordered_map>`。

最后再决定要不要按键排序。

- **有序关联容器**通常用平衡二叉搜索树实现，默认按键从小到大遍历，`find` 为 O(log n)。例如想找不低于 85 的最低分，可以用 `students.lower_bound(85)`，结果等于 `students.end()` 就说明没人达到 85 分。
- **无序关联容器**用哈希表组织元素，`find` 平均 O(1)，最坏 O(n)。只做查重或计数时可以选它们。遍历顺序没有保证，也没有 `lower_bound` 成员函数。

### 2.4 栈、队列和优先队列

栈、队列和优先队列属于容器适配器。它们用底层容器保存数据，规定了下一次能取出谁。依次放入 `90, 80, 95`，每次读出一个元素再弹出，结果如下。

| 适配器 | 取出规则 | 依次读到 |
| --- | --- | --- |
| `stack<int>` | 后进先出，`top()` 看栈顶 | 95, 80, 90 |
| `queue<int>` | 先进先出，`front()` 看队头 | 90, 80, 95 |
| `priority_queue<int>` | 默认用 `top()` 看最大值 | 95, 90, 80 |

最后放入的 95 排在普通队列的末尾，却会最先从优先队列里取出。

这三种适配器都用 `push` 放入元素，`pop()` 只删除元素，没有返回值。取值前先检查 `empty()`。`stack` 在 `<stack>` 中，另外两种都在 `<queue>` 中。

### 2.5 新标准还有哪些容器？

- C++23 增加了四种保持键有序的容器适配器，分别是 `flat_set`、`flat_multiset`、`flat_map` 和 `flat_multimap`。它们默认用 `vector` 存储数据，查找快，中间插入、删除可能要移动大量元素。
- C++26 的序列容器还包括 `inplace_vector` 和 `hive`。前者容量固定，实际长度可变。后者适合频繁插入、删除且希望其他元素的地址保持稳定的场景。

可以在 [C++ 标准草案的容器库总览](https://eel.is/c++draft/containers.general) 中按头文件查阅。做题时先看评测环境支持哪个标准。

## 3. 迭代器

### 3.1 为什么 end() 要多走一步？

把成绩按从小到大排好，再给最后加一个 95。用 `a.begin()` 作为起点，每次往右走一步，就能得到下面这些位置。

```text
偏移量     0     1     2     3     4
元素      80    90    90    95    ?
          ↑                       ↑
        begin()                 end()
```

图里的问号只是一个位置，那里没有可以读取的元素。STL 算法常用左闭右开区间 `[first, last)`，从 `first` 开始，走到 `last` 就停。

- `[0, 4)` 包含下标 0、1、2、3，一共 4 个元素。
- `[1, 3)` 只包含下标 1、2，正好是两个 90。
- `[2, 2)` 一个元素也没有。空容器的 `begin()` 和 `end()` 也相等。

这样写有个好处，区间长度就是右端点减左端点。把 `[0, 4)` 拆成 `[0, 2)` 和 `[2, 4)`，中间的元素不会重复，也不会漏掉。

### 3.2 怎么读迭代器指向的值？

```cpp
#include <iostream>
#include <vector>
using namespace std;

int main(){
    vector<int> a = {80, 90, 90, 95};
    auto first = a.begin() + 1;
    auto last = a.begin() + 3;
    for(auto it = first; it != last; it++) cout << *it << ' ';
    return 0;
}
```

程序输出 `90 90`。`auto` 让编译器根据右边的表达式推断类型，`it` 记录当前位置，`*it` 取出这个位置上的元素，`it++` 移到下一个位置。

如果只想遍历整个容器，范围 `for` 更简洁。下面三种写法各自独立，假设 `a` 是一个 `vector<int>`。

```cpp
for(int x : a) cout << x << ' ';         // 读一份副本
for(int &x : a) x++;                     // 每个原元素加 1
for(const auto &x : a) cout << x << ' '; // 只读，不复制元素
```

前面遍历 `multimap` 时，每个元素是一对数据，类型是 `pair<const int, string>`。`p.first` 是分数，`p.second` 是姓名。用迭代器访问时，`it -> second` 就是 `(*it).second`。

### 3.3 为什么 list 不能用 sort？

试着想一下，给你一个链表节点，要找它后面第 100 个节点，你得顺着链表一步一步走。数组知道起点和偏移量，就能直接算出目标位置。

不同的迭代器能做的事情也不同。C++17 中常见的五类迭代器可以这样记。

| 类型 | 能做什么 |
| --- | --- |
| 输入迭代器 | 逐个读，可能只能遍历一遍 |
| 输出迭代器 | 逐个写，比如向容器末尾追加元素 |
| 前向迭代器 | 能向前走，也能从同一起点重复遍历，如 `forward_list` |
| 双向迭代器 | 还能用 `--it` 向回走，如 `list`、`set`、`map` |
| 随机访问迭代器 | 能在 O(1) 时间内用 `it + k` 跳转，如 `vector`、`deque`、`array` |

`std::sort` 需要随机访问迭代器。给链表排序时，`list` 和 `forward_list` 都有自己的成员函数，直接写 `a.sort()` 即可。

能往哪个方向走，和能不能修改元素是两回事。`set` 的迭代器能双向移动，但不能通过它修改键，否则可能破坏原来的顺序。

### 3.4 边遍历边删除

假设要删掉全部不及格的成绩。下面这组数据特意把 50 和 55 放在了一起。如果删除 50 后继续把下标加一，就会跳过补到原位置的 55。

```cpp
#include <iostream>
#include <vector>
using namespace std;

int main(){
    vector<int> a = {80, 50, 55, 90};
    for(auto it = a.begin(); it != a.end(); ){
        if(*it < 60) it = a.erase(it);
        else it++;
    }
    for(int x : a) cout << x << ' ';
    return 0;
}
```

输出是 `80 90`。`vector` 删除元素后，原位置以及它后面的迭代器都会失效。`erase` 返回下一个待检查的位置，如果删的是最后一个元素，就返回新的 `end()`。

插入也要小心。`push_back` 触发扩容、重新分配存储空间时，原来的迭代器、指针和引用都会失效。

## 4. 算法

### 4.1 只查一次，直接扫一遍

给你一张还没排过序的成绩单，只问一次有多少人考了 90 分。直接用 `count` 扫一遍就行，时间复杂度为 O(n)。如果只想知道第一个 90 在哪，用 `find`。

```cpp
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main(){
    vector<int> a = {90, 80, 90, 95};
    auto it = find(a.begin(), a.end(), 90);
    if(it != a.end()) cout << it - a.begin() << '\n';  // 0

    cout << count(a.begin(), a.end(), 90) << '\n';     // 2
    cout << *max_element(a.begin(), a.end()) << '\n';  // 95
    cout << accumulate(a.begin(), a.end(), 0LL) << '\n';  // 355
    return 0;
}
```

这几个函数的返回值不同。

- `find` 返回第一个匹配的位置，找不到就返回区间右端点。先判断 `it != a.end()`，再用 `*it` 取值。
- `count` 直接返回出现次数，找不到就是 0。
- `min_element` 和 `max_element` 返回最小值和最大值所在的位置。空区间会返回右端点，所以数据可能为空时，要先判空再解引用。
- `accumulate` 从第三个参数开始累加。写 `0LL` 就用 `long long` 累加。写 `0` 会用 `int` 累加，即使最后用 `long long` 接收，也可能早已溢出。

前面几个算法在 `<algorithm>` 中，`accumulate` 要单独包含 `<numeric>`。

### 4.2 同一批数据要查很多次

如果每次都问「有多少人的成绩落在 85 到 90 分之间，包含两端」，用 `count` 分别统计每个分数就有些麻烦了。先排一次序，之后每次只要找到两个边界。

对升序数组来说，`lower_bound` 找第一个**大于等于**目标值的位置，`upper_bound` 找第一个**大于**目标值的位置。

```text
下标       0     1     2     3
成绩      80    90    90    95
                ↑           ↑
           第一个 >= 85   第一个 > 90
```

虽然没有人考 85 分，我们依然找到了左边界。答案是 `3 - 1 = 2`。

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main(){
    vector<int> a = {90, 80, 90, 95};
    sort(a.begin(), a.end());

    auto l = lower_bound(a.begin(), a.end(), 85);
    auto r = upper_bound(a.begin(), a.end(), 90);
    cout << r - l << '\n';  // 2
    return 0;
}
```

在 `vector` 上，排序需要 O(n log n) 次比较，之后每次查询只要 O(log n)。把左边界的 85 改成 90，就能统计恰好考了 90 分的人数。如果只关心某个分数是否存在，还可以用 `binary_search`，它直接返回 `true` 或 `false`。

有两个细节值得记住。

1. 这里用的是默认的升序比较规则。如果用 `sort(a.rbegin(), a.rend())` 把数组排成降序，就不能照搬上面的升序二分写法。
2. 在 `set`、`map` 上优先用成员函数 `s.lower_bound(x)`。通用的 `lower_bound` 在双向迭代器上虽然只做 O(log n) 次比较，却可能要移动 O(n) 步。

### 4.3 排序以后怎么去重？

输入 `90, 80, 90, 95`，希望最后只剩下 `80, 90, 95`。可以用 `set`，也可以在已有的 `vector` 上完成。

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main(){
    vector<int> a = {90, 80, 90, 95};
    sort(a.begin(), a.end());
    auto last = unique(a.begin(), a.end());
    cout << a.size() << '\n';  // 4

    a.erase(last, a.end());
    cout << a.size() << '\n';  // 3
    for(int x : a) cout << x << ' ';
    return 0;
}
```

为什么第一次输出还是 4？

`unique` 只合并**相邻**的重复元素，所以先排序，让两个 90 挨在一起。接着它把保留下来的元素放到前面，返回有效区间的右端点 `last`。此时 `[a.begin(), last)` 已经是 `80, 90, 95`，后面的元素仍占着位置，不能依赖它们的值。最后调用 `erase`，容器的长度才变成 3。

前面逐个删除不及格成绩的例子，每删一个元素都可能要移动后面的一串数据，最坏要 O(n²)。如果只是要批量删掉不及格的成绩，可以把符合保留条件的元素一次移到前面，再统一删除尾部，整个过程只要 O(n)。

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

bool failed(int x){
    return x < 60;
}

int main(){
    vector<int> a = {80, 50, 55, 90};
    auto last = remove_if(a.begin(), a.end(), failed);
    a.erase(last, a.end());
    for(int x : a) cout << x << ' ';  // 80 90
    return 0;
}
```

`remove_if` 会对每个元素调用 `failed`，返回 `true` 的元素会被移出有效区间。和 `unique` 一样，它也需要配合 `erase` 才能真正缩短 `vector`。

## 5. 练习：查询成绩区间

有 `n` 名同学，成绩按学号从 1 到 `n` 的顺序输入。接下来有 `q` 次查询，每次给出学号 `k` 和两个分数 `L, R`。请输出该同学的成绩，以及全班成绩落在闭区间 `[L, R]` 内的人数。

第一行输入 `n, q`，第二行输入 `n` 个整数，接下来每行输入 `k, L, R`。保证 `1 ≤ n, q ≤ 100000`，`1 ≤ k ≤ n`，成绩和查询边界都在 0 到 100 之间，且 `L ≤ R`。

### 样例输入

```text
4 3
90 80 90 95
2 85 90
1 90 90
4 96 100
```

### 样例输出

```text
80 2
90 2
95 0
```

先试着自己写一遍。第一行输出里的 80 来自原成绩单，2 来自排序后的成绩单。最后一次查询没有人符合条件，两个边界都会落在 `end()`，相减正好是 0。

### 参考代码

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;
    vector<int> a(n);
    for(int &x : a) cin >> x;

    vector<int> b = a;
    sort(b.begin(), b.end());
    while(q--){
        int k, l, r;
        cin >> k >> l >> r;
        auto first = lower_bound(b.begin(), b.end(), l);
        auto last = upper_bound(b.begin(), b.end(), r);
        cout << a[k - 1] << ' ' << last - first << '\n';
    }
    return 0;
}
```

学号从 1 开始，数组下标从 0 开始，所以用 `a[k - 1]`。每次在 `b` 上做两次二分，总时间复杂度为 O(n log n + q log n)，额外空间复杂度为 O(n)。

这道题还有一个值得利用的条件，**成绩只有 101 种可能**。如果想把每次查询降到 O(1)，可以试着用一个长度为 102 的数组，令 `s[i]` 表示成绩严格小于 `i` 的人数。这样区间人数就是 `s[R + 1] - s[L]`。想一想，为什么查满分时需要用到 `s[101]`？

如果还不熟悉普通数组的排序，可以接着看[《C++ 数组排序：sort 入门教程》](/2026/11/02/cpp-sort-tutorial/)。想练习单调队列、堆和其他数据结构，可以看[《算法竞赛中的数据结构》](/2026/11/25/algorithm-competition-data-structure/)。
