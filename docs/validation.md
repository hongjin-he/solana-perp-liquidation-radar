# 强平价独立验证（对照 Drift 官网）

**状态：未完成。** 2026-12-01 尝试用 Drift 官方前端（app.drift.trade）只读查看抽样账户，官网未能返回任何仓位数据，因此没有官网强平价可比，下表「官网强平价」全部留空，误差未计算。本文不含任何估算或编造的数字。

## 方法
1. 从 `web/data/positions.json`（共 56 条）用固定随机种子 249 抽 20 条，涵盖 SOL/BTC 市场、多空、不同名义规模。
2. 用浏览器打开 `app.drift.trade/portfolio/trade?userAccount=<账户>`，只读：不连钱包、不登录、不签名、不交易。
3. 记录账户、市场、方向、规模、我们的强平价、官网强平价，并计算相对误差 = (我们 − 官网) / 官网。

## 样本与结果

| # | 账户 | 市场 | 方向 | 名义规模(USD) | 我们的强平价 | 官网强平价 | 相对误差 |
|---|---|---|---|---|---|---|---|
| 1 | `PeFc66RCasoc1sNnkFbnAo3zLtr9VpKNZPTjhM6NpD8` | SOL-PERP | long | 0.84 | 12.631908 | 未查到 | — |
| 2 | `RWMSj4Uup4QTEbh3GUJCjJxoquPn8tXhqCajg78RYom` | SOL-PERP | long | 8.39 | 38.330938 | 未查到 | — |
| 3 | `SkEd9AjRVqS8BxcgpACLNrabhGz3pk9kVY5cQLCr87n` | SOL-PERP | long | 8.39 | 57.700299 | 未查到 | — |
| 4 | `bkZG8ytPZpZzqny1TdUZdxRc8FpcugKm5sz9mNGSQyL` | SOL-PERP | long | 5.88 | 19.070387 | 未查到 | — |
| 5 | `UFFGUyikY6mJqyXj2UQ6vgCvTjgA9hM3r3d12E3dGnu` | SOL-PERP | long | 3861.47 | 53.590445 | 未查到（已尝试，页面无数据） | — |
| 6 | `SsuLNYZzPJiHpUVr2KvcfHZDUBjcvpEwn3KS8BNjEff` | SOL-PERP | long | 38.61 | 57.823571 | 未查到 | — |
| 7 | `esMPHckY5tPvJbq5vK9yFxt3uGeBx8dwov3fsBUrot5` | SOL-PERP | short | 1511.01 | 104.48458 | 未查到 | — |
| 8 | `dgpEishUBkTesMsnh7CsmVXc7tWaRhKCJi2gcAFjLUB` | SOL-PERP | short | 3849.72 | 126.806252 | 未查到 | — |
| 9 | `NH5vqzTMduhNsvpcsJUnS9KMcaZaQHqDJ3PjtxzPfxU` | SOL-PERP | long | 119.20 | 55.841177 | 未查到 | — |
| 10 | `aYogk4dnDhkoPAEHc4RND2i49f12MK7MBTq8qvaNKJp` | BTC-PERP | short | 231.60 | 68901.436102 | 未查到 | — |
| 11 | `fbpBLst9BjL7y92b6BxyabffVyDtLRKFni5xSiK3SpA` | SOL-PERP | short | 0.84 | 240.378398 | 未查到 | — |
| 12 | `73WmRnuLZoAkLzJ7NoK4bj5SgU8Ug3eswYYzrFkE5fZ` | SOL-PERP | long | 8.39 | 29.754768 | 未查到 | — |
| 13 | `17SwfsntM6iK11ZKK8FBGae5mehfk5EjqbSWNua9ttg` | SOL-PERP | long | 83.94 | 38.986902 | 未查到（已尝试：本批首个测试账户 13Uu… 之外未单独打开） | — |
| 14 | `esMPHckY5tPvJbq5vK9yFxt3uGeBx8dwov3fsBUrot5` | BTC-PERP | short | 1130.77 | 90608.813997 | 未查到 | — |
| 15 | `HSJYXbhyThqHJuW9V6PM54Mb51s3hFHuFnwqP6w3tns` | SOL-PERP | long | 19.31 | 9.874855 | 未查到 | — |
| 16 | `NngDpXyBMqJBUCGgYVR1kbQ7URG5DBjQgHeyDE6D4Sz` | SOL-PERP | long | 8.39 | 42.123279 | 未查到 | — |
| 17 | `H5PEzuGXz6nAWMof1EQJ1rpo3MshUcZmD3u56KsCLrC` | SOL-PERP | long | 16.79 | 48.570904 | 未查到 | — |
| 18 | `144ANSW8pRCkM4Magyo84JNuTWu7bGx7R7exFQJUmgAr` | SOL-PERP | short | 0.84 | 12688.376878 | 未查到 | — |
| 19 | `G2teMEWykRwdH6mpCA4FVEeXsHvVpJxbWgN2P9Q8RfY` | SOL-PERP | short | 19.31 | 133.777136 | 未查到 | — |
| 20 | `fEwm51AmECQcpsxQuwQVpDz9frDyY1BixjfLjJZ3Y92` | SOL-PERP | short | 8.39 | 1385.70599 | 未查到 | — |

## 误差统计
无（0/20 条取得官网数值）。

## 查不到的原因
- 2026-12-01 打开页面时，顶部横幅显示：Drift 因协议内异常活动被暂停，直至另行通知。
- 页面同时弹出「RPC Connection Error: Unable to connect to Drift」，账户价值、账户健康度均显示占位符「-」。
- 实际打开了 2 个账户页（#5 `UFFG…GnU` 与另一个测试账户 `13Uu…fLfW`，后者不在 20 个样本内），表现相同，故判断不是个别账户问题。其余 19 条未逐个打开（同一故障，重复无意义）。我没有点「Change RPC」，因为那会改前端设置，且不确定能否绕开暂停。

## 样本本身的局限（后续验证前需先处理）
- 样本里大量是名义规模不足 100 美元的小仓位，对验证意义有限，下一轮应按名义规模分层抽样。
- `positions.json` 只给出账户地址，没有子账户编号。Drift 一个钱包可有多个子账户，页面需确认查看的是同一子账户。
- 同一账户有多个市场仓位时（如 `esMP…ot5` 有 SOL、BTC、ETH 三条），Drift 的强平价按全账户保证金计算，我们是否同口径需要在验证时核对。

## 下一步
- 等 Drift 恢复后重跑（进展见其 X 账号 @DriftProtocol）。
- 备选：不依赖前端，用 Drift SDK 在本地只读取链上账户，对照协议自己的强平价函数输出；需要可用的 Solana RPC。
