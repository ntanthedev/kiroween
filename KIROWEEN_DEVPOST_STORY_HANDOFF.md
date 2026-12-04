# KIROWEEN 2026 — Project Story & Development Handoff

**Dành cho thành viên viết bài Devpost | Cập nhật 03/12/2026**

Tài liệu này là brief biên tập, không phải handoff để agent tiếp tục code. Mục tiêu: hiểu game, lý do xây dựng, quá trình chuẩn bị và sử dụng Kiro, các thành quả có bằng chứng, rồi viết bài dự thi tiếng Anh theo 7 mục của Devpost. Không cần đọc toàn bộ hội thoại hoặc các tài liệu vận hành cũ.

**Repo:** https://github.com/ntanthedev/kiroween  
**Tên case đầu tiên:** Đêm Xé Sổ / The Torn Passbook. Tên thương hiệu chính thức của cả game cần đội xác nhận.  
**Thể loại:** first-person 3D web mystery / educational psychological horror.  
**Hạng mục đề xuất:** Costume Contest (chưa xác nhận lúc nộp).

## 1. Tóm tắt cho người chưa biết dự án

Một game điều tra tâm lý về lừa đảo trực tuyến, đặt trong một căn phòng Việt Nam. Thay vì dạy người chơi bằng bài giảng hay quiz nhận diện lừa đảo, game cho họ làm thám tử tìm dấu vết, rồi tua ngược thời gian để nhập vai chính nạn nhân. Người chơi trải nghiệm vì sao một lời đề nghị tưởng như đáng tin có thể biến thành cái bẫy, trước khi tự đưa ra lựa chọn ở thời điểm còn có thể ngăn thiệt hại tiếp theo.

**Thông điệp cốt lõi:** Biết dấu hiệu lừa đảo là một chuyện; nhận ra chúng khi bị đặt dưới áp lực tâm lý lại là chuyện khác. Không đổ lỗi cho nạn nhân. Nỗi sợ đến từ sự thao túng, cô lập, mất tiền và cảm giác không còn lối thoát, không chỉ từ jumpscare.

**English pitch đề xuất:** *Investigate the aftermath of an online scam, rewind time, and step into the victim’s shoes. Can you recognize manipulation before the next irreversible decision?*

Đây là định hướng biên tập suy ra từ thiết kế game, không phải lời kể đã xác nhận về nguồn cảm hứng cá nhân. Hỏi đội xem có câu chuyện thật, bài báo hoặc tình huống nào khởi nguồn ý tưởng; nếu không, dùng vấn đề xã hội chung và nói rõ kịch bản hư cấu. Không bịa người thân từng bị lừa hoặc số liệu tác động.

## 2. Game hoạt động thế nào — phạm vi thiết kế Case 01

Game hướng tới desktop web, điều khiển bàn phím và chuột, một căn phòng low-poly, hai ngôn ngữ VI/EN, thời lượng thiết kế khoảng 6–10 phút. Không cần tài khoản theo phạm vi thiết kế. Không biến dự án thành game open-world hoặc nhiều vụ án hoàn chỉnh trong MVP.

| Giai đoạn | Trải nghiệm người chơi | Mục đích |
|---|---|---|
| ACT1 — Investigation | 23:40, thám tử đi vào phòng, tương tác sổ, laptop, điện thoại và vật chứng khác; tìm 7 clues. | Tự quan sát, kiểm chứng dấu vết, hiểu bối cảnh. |
| ACT2 — Deduction | Ghép bằng chứng để giải 3 kết luận; đủ kết luận mới cho phép bấm Reconstruct. | Không chỉ thu vật phẩm: dùng thông tin để lập luận. |
| ACT3 — Rewind | Trở về 23:15 trong vai cô Lan. Bốn beat tái hiện lời mời đầu tư, lợi nhuận ban đầu, áp lực và cuộc gọi cuối. | Trải nghiệm góc nhìn nạn nhân, hiểu cơ chế thao túng. |
| ACT4 — Debrief | Thấy hệ quả lựa chọn trước khi xem timeline, phản hồi về 5 kỹ năng media literacy, các phương án khác và nguồn tham khảo. | Chuyển trải nghiệm thành bài học có thể áp dụng. |

### Kịch bản và cú twist (spoiler nội bộ)

Cô Lan tin vào lời mời đầu tư vì khoản nạp thử thực sự cho lợi nhuận, cộng đồng liên tục củng cố niềm tin, sau đó bị thúc ép giữ bí mật và tài khoản bị đóng băng. Cô đã mất 300 triệu đồng và vay thêm 20 triệu. Một người giả danh cán bộ thu hồi vốn nhắn tin đòi thêm tiền, trong khi người gọi điện là Minh, con trai cô. Tờ vay và tin nhắn là hai bằng chứng giúp phơi bày cái bẫy thứ hai.

Bốn beat giải thích từng bước sự tin tưởng biến thành áp lực. Không có countdown tự chọn thay người chơi. Ba lựa chọn được thiết kế như sau:

- A: chuyển thêm 20 triệu, mất thêm tiền.
- B: từ chối cuộc gọi của Minh, không chuyển thêm tiền, nhưng vẫn đối diện vấn đề một mình.
- C: nghe Minh, giữ lại 20 triệu, cùng lưu chứng cứ và tìm hỗ trợ/trình báo.

**300 triệu đã mất trước cả ba nhánh.** Không có kết thúc kỳ diệu lấy lại tiền. Game cho thấy việc ngăn thiệt hại tiếp theo và phá vỡ sự cô lập vẫn có ý nghĩa. Trong bài công khai nên giữ lại một phần twist; video có thể trình diễn một lựa chọn và debrief, không cần spoil hết.

### Scope mở rộng

Case 02 — Đầu dây bên kia / The Other End: hồ sơ hư cấu về Margaret, giáo viên nghỉ hưu ở Ohio, mất 48.500 USD vì hỗ trợ kỹ thuật giả. Mục tiêu giáo dục là kiểm chứng nguồn và nhận biết khi chưa đủ bằng chứng xác định danh tính người gọi. Trong scope MVP, Case 02 chỉ chuyển từ Locked sang Coming Soon sau khi hoàn thành Case 01, Case 03 vẫn khóa. Không mô tả Case 02 là playable nếu chưa thực sự làm xong.

## 3. Timeline phát triển: từ research tới triển khai

Đây là phần quan trọng để viết How we built it và What we learned. Thứ tự dưới đây dựa vào playbook/handoff, lịch sử chuẩn bị và Git; không phải log thời gian từng prompt.

| Giai đoạn | Nội dung đã làm / đã lên kế hoạch | Trạng thái và bằng chứng |
|---|---|---|
| Research trước code | Nghiên cứu thể lệ, tiêu chí, bài thắng Kiroween 2025, tài liệu Kiro về specs, steering, hooks, MCP, subagents; tham khảo hai repo starter. | Có trong playbook và context chuẩn bị. Không nói đã fork/tích hợp starter nếu không có bằng chứng. |
| Product scoping | Cân nhắc 2.5D, full 3D, nhiều phòng; chốt một phòng ở hai thời điểm, giữ di chuyển và tương tác, ưu tiên gameplay hơn asset nặng. Viết kịch bản song ngữ. | Handoff + `docs/story/`. |
| AI workflow setup | Tạo AGENTS.md, steering, cấu hình MCP; xác định Kiro là người thực hiện chính; lập chiến lược review độc lập và phân việc. | Có file trên Git; một số phương án model/agent là kế hoạch, không cần liệt kê chi tiết trong bài. |
| Requirements-first | Trao đổi với Kiro để biến ý tưởng thành luật gameplay, acceptance criteria, edge cases và phạm vi MVP; duyệt requirements trước design. | `case-engine/requirements.md`, requirements IR/RD; nội dung kịch bản. |
| Design & design review | Thiết kế reducer/store/selectors, module, data model, luật chuyển phase và test properties. Đối chiếu design với requirement, thảo luận mâu thuẫn trước generate tasks. | `case-engine/design.md`; playbook ghi nhiều finding cụ thể. |
| Dependency-aware tasks | Chia task theo feature, milestones, thứ tự phụ thuộc, file ownership và tiêu chí kiểm chứng. Chốt public contract trước khi chia consumer; chạy việc độc lập theo nhóm, không cho nhiều agent cùng sửa một vùng file. | `case-engine/tasks.md`: 41 execution groups, 99 checkbox đã đánh dấu xong ở snapshot. PR cho thấy các task test có nhánh độc lập rồi tích hợp. Chưa có số giờ tiết kiệm đo được. |
| Implementation & regression | Triển khai case engine theo checkpoint; review, sửa lỗi, kiểm bằng unit, integration và property-based tests. | PR #7–#19, hook, CI. PR #19 báo 1.265 tests qua ở 59 file. |
| 3D room + rewind UI | Hai feature spec tiếp theo: investigation-room (IR) và rewind-and-debrief (RD). Review biên ACT2/ACT3, input, camera, pause, sequencing; chia task theo dependency. | Hai requirements ở main, hai design ở nhánh integration/case-engine-18-21. Theo thành viên phát triển, đang làm các task cuối để chuẩn bị test; code mới chưa quan sát được trên Git remote. |
| Test game & submission | Browser playtest, sửa lỗi, deploy, quay video, hoàn tất bài dự thi. | Đang chuẩn bị; cập nhật theo kết quả thực tế trước nộp. |

### Bản chất quy trình Kiro

```text
Idea & research → Steering + story sources
              → Requirements + acceptance criteria → human review
              → Design + invariants + interface contracts → review & resolve conflicts
              → Tasks + dependencies + milestones + ownership
              → Implement independent tasks / integrate dependent tasks
              → Hook + tests + reviewer + CI → fix & recheck
              → Browser playtest → feedback → submission
```

Bài học là Kiro giúp biến vibe coding thành quy trình có tài liệu, điểm duyệt, ranh giới và bằng chứng kiểm chứng. Không phải viết thật nhiều markdown để lấy điểm. Spec có ích khi quyết định trong đó được thể hiện bằng hành vi và test thật. Nếu thay đổi gameplay, đồng bộ source of truth trước khi mở rộng code.

## 4. Kiro được sử dụng cụ thể như thế nào?

Phân biệt **đã xác nhận** (có file/PR), **theo handoff** (quy trình được mô tả), và **kế hoạch/cần xác nhận** (chưa có bằng chứng thực thi).

| Tính năng | Dùng như thế nào | Bằng chứng và cách kể |
|---|---|---|
| Specs | Requirements → Design → Tasks, chia theo 3 feature spec; acceptance criteria và property giúp truy ngược behavior. | Có cả ba bộ spec theo các mức hoàn thành khác nhau. Kể việc duyệt/chỉnh trước khi code. |
| Steering | Product giữ scope và narrative; Tech giữ stack, architecture; Structure giữ folder convention và commands. | `.kiro/steering/{product,tech,structure}.md`. AGENTS.md bổ sung quy tắc ownership, Git, thứ tự đọc. |
| Task dependencies | Chốt reducer/API/store trước consumer; các test độc lập và milestone có thể chạy/merge riêng; tích hợp theo checkpoint. | Task list engine có 41 execution groups. PR #13, #14, #16 ghi base/head và các task song song hoặc stacked. Không gọi tất cả 41 nhóm là chạy đồng thời. |
| Hooks | `case-engine checks`: PostTaskExec gọi `npm run typecheck && npm run test && npm run lint`, timeout 300s. | File `.kiro/hooks/case-engine-checks.json` có thật. Nói đã cấu hình tự động kiểm sau task; không suy ra mọi lần hook đều chạy thành công. |
| Custom subagent | `engine-reviewer` chỉ đọc diff/spec/test evidence, đưa requirement, cách tái hiện, expected/actual, player impact; trả PASS/NEEDS_CHANGES và điều chưa kiểm. | `.kiro/agents/engine-reviewer.md`; handoff xác nhận đã gọi được. PR #11/#12 có finding review và fix. |
| Context7 MCP | Dự kiến tra API/docs theo version thay vì dựa vào kiến thức model. | MCP đã cấu hình; hỏi thành viên ví dụ lần gọi cụ thể trước khi viết đã dùng để giải quyết lỗi API nào. |
| Playwright MCP | Dự kiến chơi browser như người dùng, kiểm W/E, overlay, clues, kết luận, rewind, ending. | Đã cấu hình; cần trace/capture hoặc báo cáo run thực để claim E2E. |
| Chrome DevTools MCP | Dự kiến kiểm console, asset load, Canvas, input và render khi có build. | Đã cấu hình; chưa xác nhận một finding đã xử lý. |
| Sequential Thinking MCP | Hỗ trợ phân rã vấn đề khó khi phân tích design/phụ thuộc. | Có cấu hình; chưa xác nhận lần dùng thực tế. |
| Skills / powers | Đã xem xét cách dùng tài liệu/skill hoặc workflow để tránh lặp hướng dẫn. | Không thấy `.kiro/skills` hay power riêng ở snapshot main. Chỉ ghi đã nghiên cứu/lên kế hoạch, hoặc bổ sung tên và bằng chứng nếu máy local có. Không gọi steering, MCP hay subagent là skill. |
| Multi-agent & external tools | Kiro chủ trì spec, implementation, integration; reviewer độc lập; Claude Code/Gemini/Codex có thể phụ trách review, test hoặc phần biệt lập. | Một số commit có co-author Claude; handoff mô tả kế hoạch phân vai. Ghi công đúng người/công cụ đã thực sự làm, không claim 100% Kiro hoặc đã dùng tất cả model. |

### Kiến trúc kỹ thuật

Stack xác nhận ở main: TypeScript, React, Vite, Zod, Vitest, fast-check, ESLint, GitHub Actions (Node 22). Three.js / React Three Fiber (R3F) là stack đích cho phòng 3D; xác nhận dependency và bản build local trước khi ghi là hoàn tất.

- Engine TS thuần: reducer xử lý action và luật chuyển phase; store giữ state/event của run; selectors cung cấp dữ liệu cho presentation; Zod kiểm case data và các tham chiếu. Đây là nền tảng để kiểm thử logic độc lập với WebGL.
- World: camera, di chuyển, hit/interaction, vật thể và scene. UI: HUD, notebook, màn điện thoại/laptop, bảng suy luận, pause và debrief. Cả hai đọc cùng engine API công khai, `src/app` composition root ghép chúng.
- IR/RD: cùng căn phòng ở hai thời điểm; chuyển quyền camera/presentation khi rewind; không để hai module ghi cùng state hoặc input. Dữ liệu case và bản dịch tách khỏi logic, nhưng engine vẫn có luật riêng Case 01 — không tuyên bố engine đã hỗ trợ tùy ý nhiều case.
- Chất lượng: test ví dụ, integration, PBT (fast-check) cho invariants; CI kiểm mỗi PR và main. Property-based test tạo nhiều input/action sequence để thử tính chất hệ thống, thay vì chỉ một happy path. Không thay thế playtest thật.

## 5. Những khó khăn và thành quả có thể kể bằng ví dụ thật

Chọn 2–3 ví dụ có tác động lên người chơi; không cần dồn mọi chi tiết kỹ thuật vào Devpost.

### Ví dụ A — Luật game phải đúng dù người chơi không đi theo thứ tự dự kiến

Người chơi có thể mở sổ nhiều lần, nhập sai PIN, ghép kết luận sai hoặc giải đúng theo thứ tự khác. Engine phải không cộng lặp clue, không nhận action không hợp lệ, chỉ mở Reconstruct khi đủ điều kiện, reset đúng run. Việc viết requirement/acceptance criteria trước và kiểm bằng properties giảm nguy cơ chỉ đúng happy path. PR #8 kiểm store/menu/notebook integration; PR #13 triển khai deduction, rewind và hints. Đây là test engine, không phải footage 3D.

### Ví dụ B — Review độc lập phát hiện lỗ hổng của chính quy trình kiểm thử

PR #11 sửa P33 về event cũ khi restart và tăng chất lượng test/ghi chú sau review M2/M3. PR #12 sửa typed phone gate để lỗi đánh máy không lọt qua TypeScript, placeholder markers và tiêu đề ending tiếng Việt. Đây là ví dụ có diff thật về reviewer, thay vì nói chung chung AI giúp sửa bug. Mô tả cụ thể phần finding nào do Kiro subagent phát hiện nếu log xác nhận; PR không tự chứng minh mọi finding do đúng subagent đó tạo ra.

### Ví dụ C — Phát hiện mâu thuẫn trước khi triển khai 3D

Review hai design IR/RD cho thấy nguy cơ input bị khóa khi overlay/pause đổi, camera có hai writer ở lúc rewind, state presentation không đồng nhất khi đổi run, và đường W thẳng từ spawn có thể không nhắm trúng cuốn sổ theo layout cũ. Đề xuất chốt shared presentation contract, một owner cho mỗi state/camera, quy tắc Pointer Lock, acceptance check spawn→W→label→E và test remount/restart. Đây là finding ở design, chưa xác nhận là bug runtime hoặc đã fix. Sau khi game được test, bổ sung PR/trace thực nếu đã giải quyết.

### Những số liệu đã kiểm từ GitHub

| Số liệu | Ý nghĩa và giới hạn |
|---|---|
| 99/99 checkbox | Case-engine tasks.md ở main@0187292; có thể gồm checkbox cha/con, không phải 99 feature độc lập hoặc toàn bộ game. |
| 41 execution groups | Lịch nhóm task của case-engine trong tasks.md, không đồng nghĩa 41 agent hay 41 nhóm chạy đồng thời. |
| P1–P38 | Spec coverage test kiểm các property tags và file ví dụ; không phải 38 lỗi đã tìm ra. |
| 59 test files, 1.265 tests | PR #19 báo clean-checkout npm ci, typecheck, test, lint đều exit 0; đây là báo cáo PR, không phải run mới của người viết brief. |
| CI success | Run 47055395404 cho main@0187292 đã success theo GitHub Actions. Chưa có production build/E2E trong workflow snapshot. |

## 6. What we learned — trọng tâm viết sâu

Đây là bài học của quá trình phát triển, không chỉ list công cụ. Có thể chọn 4 ý dưới đây để viết khoảng 150–220 từ tiếng Anh:

1. **Requirements trước code:** mô tả hành vi người chơi, trường hợp lỗi, tiêu chí nghiệm thu. Trao đổi với Kiro và tự duyệt requirement thay vì giao prompt mơ hồ. Một requirement rõ cho phép reviewer và test đánh giá cùng một kết quả.
2. **Design là hợp đồng giữa các phần:** xác định ai sở hữu state, ai đọc selector, camera đổi quyền lúc nào, input khóa/mở ra sao. Review chéo các feature spec trước khi generate tasks, tránh mỗi agent hiểu một kiểu. Đây là kỹ năng thiết kế hệ thống, không phải chỉ biết prompt.
3. **Parallelism có điều kiện:** task độc lập có thể chạy song song khi đã chốt dependency và ownership; task phụ thuộc phải chờ API/contract. Mỗi milestone có checkpoint và evidence, giúp nhiều phiên tiếp tục mà không đọc lại hết hội thoại. Kỳ vọng tiết kiệm thời gian và giảm merge conflict, không bịa % hay số giờ tiết kiệm.
4. **Quality gates & independent review:** hook chạy lệnh kiểm tự động, subagent đối chiếu acceptance criteria, property-based tests thử chuỗi action ngoài happy path, CI làm gate chung. AI-generated code vẫn cần được kiểm chứng, không tin chỉ vì agent nói xong.
5. **Scope và playability:** một case hoàn chỉnh có giá trị hơn nhiều phòng/vụ dang dở. Tách engine khỏi render, dựng vertical slice trước rồi mới polish. Khi có browser test thực, kể thêm bài học giữa test logic và trải nghiệm thật.
6. **Educational game design:** thay vì phán xét nạn nhân hoặc dạy đáp án trước, để người chơi tự gặp áp lực, quyết định rồi hiểu hệ quả. Nỗi sợ phải phục vụ bài học; giữ readability và giảm hiệu ứng. Cần playtest để xác nhận người mới thật sự hiểu.

Câu kết gợi ý: *We learned that the real value of an AI coding agent is not just faster code generation, but turning a complex idea into a sequence of explicit, reviewable, and testable decisions.*

## 7. Tham khảo các đội thắng Kiroween 2025 — học cách kể, không sao chép

| Dự án | Điều họ kể trong bài dự thi | Áp dụng vào bài của mình |
|---|---|---|
| [InteractionKit](https://devpost.com/software/kiro-interactionkit), hạng nhất toàn cuộc | Họ mô tả hook tự nối gesture mới vào nhiều module, steering giữ tách logic và Context7 tra API. | Nêu chính xác hook kiểm type/test/lint, reviewer và một invariant cụ thể; chứng minh bằng PR thay vì danh sách công cụ. |
| [SpookBnB](https://devpost.com/software/spookbnb-when-dark-mode-gets-truly-dark), hạng ba toàn cuộc theo playbook | Kể rõ specs, iterative execution, steering, tài liệu được cập nhật và hook. Horror là một cơ chế tương tác, không chỉ dark theme. | Kể cú đổi vai detective→victim, và quy trình requirement→design→tasks→review. |
| [Haunted House Party](https://devpost.com/software/haunted-house-party), giải Bonus: Blog Post theo handoff | Dùng steering cho không khí phòng, specs cho mini-game, gặp khó với asset 3D nặng và animation. | Kể lý do chọn phòng low-poly và vertical slice; chỉ claim tối ưu performance khi có kết quả đo. |
| [Impulse Kit](https://devpost.com/software/impulse-kit), Best Skeleton Crew và Most Creative | Xây vòng chơi đầu tiên dựa trên spec rồi mới mở rộng sang ví dụ khác. | Hoàn thiện Case 01 trước, Case 02 là roadmap. Đừng hy sinh trải nghiệm chính để cố nhiều nội dung. |

Hai repo đã tham khảo trong giai đoạn chuẩn bị: [kiro-hackathon-kit](https://github.com/AbdulHadi1010/kiro-hackathon-kit) (starter workflow, steering/reviewer/hook) và [dynamous-kiro-hackathon](https://github.com/coleam00/dynamous-kiro-hackathon) (nhịp prime→plan→execute→review). Chỉ dùng làm tham khảo; nếu lấy code hoặc assets, phải ghi nguồn/license tương ứng.

## 8. Gợi ý điền từng mục Project Story

Viết bằng tiếng Anh, ngôi *we* nếu là đội. Tổng độ dài đề xuất 550–850 từ (không phải giới hạn của BTC). Dành nhiều không gian cho How we built it và What we learned. Phần bên dưới là scaffold biên tập, không phải bản nộp cuối.

| Mục Devpost | Nội dung nên đưa | Cần hỏi/kiểm trước khi chốt |
|---|---|---|
| Inspiration | Vấn đề lừa đảo, khoảng cách giữa nhận biết và quyết định dưới áp lực; ý tưởng psychological horror có mục đích giáo dục. | Nguồn cảm hứng thật của đội, nguồn báo nếu có. |
| What it does | Vòng chơi thám tử → 7 clues/3 deductions → rewind → lựa chọn → debrief; 3D web, VI/EN nếu đã chạy. | Luồng thực tế, tính năng nào cắt, tên game. |
| How we built it | Research & scope; steering; requirements/design/tasks; dependencies/parallelism; hook, reviewer, PBT, CI; stack; MCP gắn việc thật. | Xác nhận lần dùng MCP/skills, thư viện 3D, người/công cụ làm việc cụ thể. |
| Challenges we ran into | Một hoặc hai finding design/review; khó đồng bộ state/phase hoặc maintain test; 3D chỉ kể bug đã gặp thật. | PR/commit/trace fix thực; không kể lỗi giả. |
| Accomplishments | Engine milestones, 1.265 tests ở PR #19, P1–P38, reviewer, hook; playable journey nếu test pass. | Demo URL, screenshot, kết quả playtest và phạm vi tests cuối. |
| What we learned | Spec-driven development, duyệt requirement và design, chia task theo dependency, làm song song có owner, tự động kiểm, giới hạn AI. | Bài học cá nhân/nhóm thực tế, một sự cố dẫn tới thay đổi cách làm. |
| What's next for [game title] | Case 02, mở rộng thêm loại scam, cải tiến accessibility và đánh giá hiệu quả giáo dục. | Roadmap đội thật sự muốn theo; không hứa tích hợp đối tác chưa có. |

## 9. English starter draft — sửa theo build thực tế rồi mới nộp

Bản mẫu dưới đây cố ý phân biệt engine đã có bằng chứng với gameplay đang hoàn thiện. Bỏ các ghi chú trong ngoặc vuông sau khi xác nhận. Không dùng số liệu tests như bằng chứng game đã hoàn thành hoặc hiệu quả giáo dục đã được chứng minh.

### Inspiration

Recognizing an online scam from a list of warning signs is very different from recognizing one when trust, fear, and urgency are working against you. We wanted to explore that gap through a game rather than a traditional awareness quiz. By combining a detective mystery with psychological horror, we set out to show not only what happened, but also why a seemingly reasonable person might fall for manipulation. [Add the team's genuine inspiration or a verified source if available.]

### What it does

Our first case, *The Torn Passbook*, is designed as a first-person mystery set in a Vietnamese room. Players investigate the aftermath of an investment scam, collect seven clues, and connect evidence to reach three deductions. The twist comes when they rewind time and experience the same story from the victim's perspective. A final decision changes what happens next, followed by a debrief connecting the player's actions to practical media-literacy lessons. [After playtesting, change the wording to describe only the features available in the submitted build; confirm VI/EN support.]

### How we built it

We began by researching Kiro's workflow and past hackathon projects, then narrowed our scope to one meaningful case rather than a large, unfinished game. We used steering documents to capture our product goals, technical conventions, and project structure. Kiro helped us turn the narrative into requirements and acceptance criteria, review the proposed design, and generate tasks organized by dependencies and milestones.

We separated the TypeScript case engine from the presentation layer so game rules could be tested independently of rendering. A shared store and public selectors provide a consistent source of truth for the interface. We organized independent work into execution groups and integrated it at checkpoints. A custom read-only reviewer subagent checks changes against the specification, while a PostTaskExec hook runs type checking, tests, and linting. GitHub Actions provides an additional quality gate. We also configured MCP servers for documentation lookup, browser testing, debugging, and structured reasoning. [Add one concrete verified MCP example and confirm the final Three.js/R3F implementation.]

### Challenges we ran into

One challenge was keeping gameplay rules consistent across different parts of the application. Reopening evidence must not duplicate clues, invalid actions must not change the game state, and a restart must not carry events from a previous run. We encoded such expectations in the specification and tested them using example-based and property-based tests. During design review, we also identified potential conflicts between investigation and rewind presentation, especially around camera ownership and input handling. [Add the confirmed fix and player-facing result from the final integration.]

### Accomplishments that we're proud of

We are proud of building a structured, testable foundation for our mystery rather than treating the game as a collection of disconnected scenes. At the case-engine checkpoint, our PR reported 1,265 passing tests across 59 files, including coverage checks for the 38 specified properties. We also established a repeatable review and validation workflow around Kiro. [Add the strongest verified playable achievement, a clip, and actual playtest outcome.]

### What we learned

We learned that effective AI-assisted development is not just about writing better prompts or generating code faster. It is about building a structured, reliable development process.

Through Kiro, we learned to translate an ambitious game concept into detailed requirements and acceptance criteria, review and refine architectural designs before implementation, and break complex features into smaller, dependency-aware tasks.

By identifying independent tasks and establishing clear ownership, we could organize work in parallel while maintaining consistency across different parts of the project. Steering documents helped preserve architectural decisions across development sessions, while custom subagents provided independent reviews.

We also learned the importance of verifying AI-generated code rather than simply trusting it. Automated hooks, property-based testing, and continuous integration helped us establish repeatable quality checks throughout development.

Most importantly, this hackathon taught us to approach AI not merely as a coding assistant, but as a development partner within a disciplined software engineering workflow. It changed how we think about planning, building, testing, and delivering software.

### What's next for [Game name]

We want to expand the experience with additional scam scenarios, including a planned second case about fraudulent technical support. We would also like to refine accessibility, strengthen the debrief, and use player feedback to understand whether the experience helps people recognize manipulation and make safer decisions. Our priority is to improve the quality and educational value of each case before expanding the case catalog.

## 10. Trạng thái hiện tại & checklist lấy dữ liệu từ thành viên đang code

**Remote kiểm ngày 03/12/2026:** main `0187292baeaa41a3cb9dee03eeb28e0a570e377e` (commit docs lúc 14:07 VN), PR #19 đã merge. Ở remote này, case-engine hoàn tất task list, CI xanh, hai requirements IR/RD có trên main; hai design nằm ở `integration/case-engine-18-21@17a0c34`. Thành viên phát triển đang hoàn thành các task cuối chuẩn bị test game. Chưa được xem build local, chưa chơi, chưa kiểm các task cuối. Cập nhật bảng dưới đây trước nộp.

| Hỏi/lấy từ người đang build | Điền kết quả thực |
|---|---|
| Tên game chính thức và hạng mục dự thi | ... |
| Nguồn cảm hứng thật và nguồn nội dung/asset | ... |
| HEAD/branch cuối, những task chưa xong | ... |
| URL public, cách chạy, stack cuối | ... |
| Menu → room → 7 clues → 3 deductions → rewind → A/B/C → debrief → replay | Pass/fail theo từng bước: ... |
| EN/VI, giảm hiệu ứng, chữ đọc được, Pointer Lock và overlay/pause | ... |
| Một ví dụ Kiro reviewer/hook/MCP thực sự giúp tìm/sửa vấn đề | Finding → action → fix → SHA/trace: ... |
| Skill/power có thật? Công cụ khác đã thực sự làm gì? | ... |
| Tổng test cuối, CI/build/E2E | Command + result + SHA: ... |
| Số người test, vướng mắc, feedback nguyên văn có phép dùng | ... |
| Video, ảnh minh họa, license và nguồn asset | ... |

### Gợi ý kiểm nhanh trước quay video

- Người mới tự chơi từ menu đến ít nhất một ending, không cần người phát triển chỉ đường. Kiểm cả ba nhánh để đảm bảo số tiền/hệ quả đúng, không tự chọn thay người chơi.
- Mở bản public ở cửa sổ riêng tư, kiểm asset và console; kiểm lại với chuột, keyboard, pause, restart và hai ngôn ngữ nếu công bố song ngữ.
- Hỏi người chơi: “Vì sao cô Lan tin lời đề nghị?” và “Khoản tiền nào còn ngăn mất được?”. Ghi nhận phản hồi thực, không dùng test code làm bằng chứng về tác động giáo dục.
- Quay clip 2:40 gợi ý: 0:00–0:15 hook; 0:15–0:55 điều tra; 0:55–1:20 deduction/rewind; 1:20–1:55 lựa chọn và hệ quả; 1:55–2:25 Kiro evidence; 2:25–2:40 URL/CTA. Chỉ quay các phần chạy thật.
- Chuẩn bị URL game, public repo, open-source license, README hướng dẫn chạy, `.kiro/` tại root, video công khai, bài tiếng Anh và attribution. Hạn chính thức: 14:00 PST 04/12/2026 = 05:00 sáng 05/12/2026 VN. Mốc nội bộ đề xuất 22:00 ngày 04/12 VN. Kiểm [Official Rules](https://kiroween.devpost.com/rules) trước submit.

## 11. Links nguồn và bằng chứng (để người viết tự kiểm)

**GitHub snapshot đã kiểm:**

- [Main 0187292](https://github.com/ntanthedev/kiroween/tree/0187292baeaa41a3cb9dee03eeb28e0a570e377e)
- [Steering](https://github.com/ntanthedev/kiroween/tree/0187292baeaa41a3cb9dee03eeb28e0a570e377e/.kiro/steering) · [AGENTS.md](https://github.com/ntanthedev/kiroween/blob/0187292baeaa41a3cb9dee03eeb28e0a570e377e/AGENTS.md) · [Story documents](https://github.com/ntanthedev/kiroween/tree/0187292baeaa41a3cb9dee03eeb28e0a570e377e/docs/story)
- [Engine requirements, design, tasks](https://github.com/ntanthedev/kiroween/tree/0187292baeaa41a3cb9dee03eeb28e0a570e377e/.kiro/specs/case-engine)
- [IR design](https://github.com/ntanthedev/kiroween/blob/17a0c34/.kiro/specs/investigation-room/design.md) · [RD design](https://github.com/ntanthedev/kiroween/blob/17a0c34/.kiro/specs/rewind-and-debrief/design.md) (nội dung đối chiếu theo handoff)
- [Hook](https://github.com/ntanthedev/kiroween/blob/0187292baeaa41a3cb9dee03eeb28e0a570e377e/.kiro/hooks/case-engine-checks.json) · [Subagent](https://github.com/ntanthedev/kiroween/blob/0187292baeaa41a3cb9dee03eeb28e0a570e377e/.kiro/agents/engine-reviewer.md) · [MCP](https://github.com/ntanthedev/kiroween/blob/0187292baeaa41a3cb9dee03eeb28e0a570e377e/.kiro/settings/mcp.json)
- [PR #7 model-based testing](https://github.com/ntanthedev/kiroween/pull/7) · [#8 notebook integration](https://github.com/ntanthedev/kiroween/pull/8) · [#11 P33 review](https://github.com/ntanthedev/kiroween/pull/11) · [#12 review fixes](https://github.com/ntanthedev/kiroween/pull/12) · [#13 deduction/rewind](https://github.com/ntanthedev/kiroween/pull/13) · [#14 flashback](https://github.com/ntanthedev/kiroween/pull/14) · [#15 debrief](https://github.com/ntanthedev/kiroween/pull/15) · [#16 restart](https://github.com/ntanthedev/kiroween/pull/16) · [#17 CI](https://github.com/ntanthedev/kiroween/pull/17) · [#18 cleanup](https://github.com/ntanthedev/kiroween/pull/18) · [#19 close engine](https://github.com/ntanthedev/kiroween/pull/19) · [CI successful run](https://github.com/ntanthedev/kiroween/actions/runs/47055395404)

**Nguồn nội bộ:** KIROWEEN_HANDOFF_TASKS_DEMO.md (mốc mới hơn), KIROWEEN_HANDOFF.md (sau M7), KIROWEEN_PLAYBOOK.md (giai đoạn design), Hướng dẫn setup Kiro.txt (chiến lược chuẩn bị/phân việc). Các tài liệu là snapshot theo thời điểm, không coi kế hoạch trong đó là việc đã hoàn thành. Thông tin sở thích giao tiếp, ngân sách/quota và phân model cá nhân đã được bỏ khỏi brief.

**Nguồn ngoài:** 4 bài Devpost thắng giải 2025 ở mục 7; [Kiro Specs](https://kiro.dev/docs/specs/), [Kiro Hooks](https://kiro.dev/docs/hooks/), [Official Rules 2026](https://kiroween.devpost.com/rules). Tham khảo cách kể và workflow, không lấy thành tích của dự án khác làm của mình.
