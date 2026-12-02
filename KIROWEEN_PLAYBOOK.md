# Làm Đêm Xé Sổ với Kiro và Claude Code

**Bản cho repo của Tân, ngày 02/12/2026.** Repo đã kết nối, chưa có code, đã có Context7, Playwright và một Chrome MCP trong `.kiro/`. Mở chính repo này trong Kiro IDE. Đặt kịch bản đã duyệt ở `docs/story/case-01-dem-xe-so.md`. Tài liệu bạn đang đọc là hướng dẫn cho người vận hành. Bạn có thể giữ nó ngoài repo để mỗi phiên agent chỉ đọc phần cần thiết.

**Nếu đang ngồi trước máy:** mở **File → Open Folder** và chọn thư mục đang chứa `.git` cùng `.kiro`. Gõ `git status --short --branch` trong terminal để biết nhánh hiện tại. Trong panel Kiro, xem trạng thái ba server. Trên Windows, `Ctrl+Shift+P` → **Kiro: Open workspace MCP config (JSON)** mở cấu hình dự án. Để token trong biến môi trường hoặc cấu hình cá nhân phù hợp. Mở chat thường cho A, một terminal chạy `claude` cho B. Khi sẵn sàng cho C mới mở Specs. Nếu thích CLI, chạy `kiro-cli --version` rồi `kiro-cli` từ thư mục repo cho phiên terminal; các bước dùng giao diện Correctness ở lại IDE. [Cấu hình MCP của Kiro](https://kiro.dev/docs/mcp/)

## 1. Bản đầu tiên người chơi phải chơi được

Trong phòng khách lúc 23:40, thám tử nhặt được giấy vay **20 triệu** dù cô Lan vừa mất **300 triệu**. Người chơi còn thiếu lời giải cho câu hỏi “Cô định dùng tiền vay làm gì?”. Khi mở điện thoại và thấy tin một người tự xưng là cán bộ hứa thu hồi tiền, chính người chơi nối hai chứng cứ ấy. Sau khi giải đủ ba cụm, người chơi đọc kết luận cuối và bấm “Tái dựng vụ án”. Căn phòng tối đi, đồng hồ tua về **23:15**, cuốn sổ vẫn nguyên. Người chơi trở thành người vừa mất tiền. Một bên là lời hứa lấy lại 300 triệu, bên kia là cuộc gọi của Minh. Người chơi chọn hành động và nhìn thấy hệ quả. Đây là đoạn cần bảo vệ nếu phải cắt scope.

**Chốt thiết kế**: một phòng 3D low-poly góc nhìn thứ nhất, có đi lại, với laptop, điện thoại, bảng suy luận và debrief bằng HTML. Dùng hai trạng thái ánh sáng/đạo cụ của cùng căn phòng. Giữ 7 manh mối, 3 kết luận, 3 lựa chọn A/B/C và mục tiêu 6–10 phút của bản duyệt. Các vụ sau có thể hiện như hồ sơ sắp có. Giữ nút bắt đầu vụ đầu dễ thấy. Khung tiếng Việt cho bối cảnh và một đường chơi tiếng Anh đầy đủ cho giám khảo. Brief cũ còn hữu ích về điều tra dựa trên bằng chứng và khả năng chơi lại, nhưng tên vụ cũ và giới hạn thế giới 2D đã được kịch bản mới thay thế.

**Stack mình chọn**: Vite, React, TypeScript, Three.js qua React Three Fiber, dùng Drei khi một helper thực sự thay được code camera/điều khiển. Làm phòng bằng khối đơn giản trước, va chạm bằng biên phòng và vài hộp đồ nội thất. Bộ luật viết bằng TypeScript thuần, dữ liệu vụ án kiểm bằng Zod, test bằng Vitest + fast-check, hành trình trình duyệt bằng Playwright. Build tĩnh ra `dist/`. Core chơi được không cần tài khoản, backend hoặc AI trực tuyến. AI dùng ở khâu phát triển. [R3F và tương thích phiên bản React](https://r3f.docs.pmnd.rs/getting-started/installation) · [Three.js PointerLockControls](https://threejs.org/docs/pages/PointerLockControls.html)

**Quyết định có thể đảo ngược.** Cho Claude dựng phòng khối trong 60–90 phút kỹ thuật đầu tiên. Cần đi tới bàn, mở/đóng sổ, quay lại điều tra và lưu một thẻ qua đúng engine. Nếu điều khiển gây kẹt hoặc máy demo giật đến mức khó đọc, dùng camera cố định và các điểm di chuyển/bấm được trong cùng cảnh 3D. Luật chơi, bảng suy luận và hồi ức vẫn dùng chung. Khi game ổn, có thể dùng vài món nội thất CC0 và tự dựng đạo cụ Việt Nam như sổ tay, quạt, rèm hoặc bàn gỗ. [Bộ nội thất Kenney và giấy phép](https://kenney.nl/assets/furniture-kit)

## 2. Kiro làm gì, bạn làm gì

| Khi nào | Ai chịu trách nhiệm | Kết quả phải xem được |
|---|---|---|
| Trước khi có code | Kiro IDE đọc kịch bản, tạo steering ngắn và mở Feature Spec đầu tiên. Claude Code đồng thời khảo sát starter/skill ở chế độ chỉ đọc | Bạn đọc được luật thu thập thẻ, điều kiện đổi vai và hành vi của ba lựa chọn bằng ngôn ngữ người chơi |
| Khi có requirements và design | Kiro triển khai engine, hợp đồng sự kiện và test thuộc tính. Giữ quyền duyệt thay đổi luật và tích hợp cuối ở Kiro | Một ví dụ thật từ đầu vào đến trạng thái mới, test chạy được và một commit làm mốc cho các nhánh |
| Sau khi có mốc chung | Claude Code là công cụ triển khai chính của bạn cho phòng, HUD, công cụ và nội dung. Một người/agent sở hữu một vùng sửa trong mỗi đợt | Hai phiên có thể làm việc độc lập và ghép vào cùng vòng chơi |
| Khi đã có một ghép nối chạy | Kiro làm phần đổi POV và nối engine với UI. Một agent độc lập kiểm diff hoặc chơi bằng browser | Vé lỗi có bước tái hiện, task được kiểm lại từ màn hình vào game |
| Trước nộp | Bạn chơi thật, duyệt ngôn ngữ/không khí và bản quay. Kiro đối chiếu evidence, agent chạy lại build/smoke | Game public, video dưới 3 phút, README và write-up có minh chứng |

Bạn chỉ cần can thiệp ở quyết định làm thay đổi trải nghiệm, lúc chơi thử và khi nộp. Cho agent tự chọn tên component, bố cục file con, cấu trúc test hay cách dựng ghế. Ở lần duyệt thứ nhất hãy tự trả lời “Vì sao tôi đổi vai ở thời điểm này?”. Ở lần thứ hai, mở bản build như người chơi lần đầu, tìm một vật, đọc bằng chứng, thoát màn hình điện thoại và thử trả lời cuộc gọi của Minh. Agent không thể thay bạn quyết định cảnh đó có làm người chơi hiểu cô Lan hay thấy bị dạy đời.

## 3. Cây thư mục và nguồn sự thật

Đây là đích dần hình thành. Buổi đầu chỉ cần file truyện, các steering đầu tiên và spec đang làm. Để Kiro sinh file native bằng panel Specs và Hooks.

```text
AGENTS.md                         # quy ước tối thiểu dùng chung cho các công cụ
.kiro/
  settings/mcp.json               # giữ các server workspace đang có
  steering/
    product.md                    # người chơi, lời hứa sản phẩm, phạm vi demo
    tech.md                       # stack, hướng phụ thuộc giữa engine, world và UI
    structure.md                  # mỗi vùng code ở đâu, lệnh kiểm đã tồn tại
    horror-ui.md                  # fileMatch cho world/UI
    pre-submit.md                 # manual, chỉ tạo khi có quy trình release
  specs/
    case-engine/                  # requirements.md, design.md, tasks.md
    investigation-room/           # tạo tiếp khi biết hợp đồng engine
    rewind-and-debrief/           # vòng cuối, lựa chọn, debrief, chơi lại
  hooks/                          # JSON trên IDE 1.x
  agents/                         # reviewer, có thể thêm playtester
  skills/                         # nếu có quy trình tái sử dụng thực sự
docs/
  story/case-01-dem-xe-so.md       # bản được người thiết kế duyệt
  KIRO_USAGE.md                   # bằng chứng theo từng mốc thực tế
src/
  engine/                         # state, action, selector, luật chuyển phase
  cases/                          # dữ liệu có schema, khóa văn bản, nguồn
  world/                          # phòng, camera, ánh sáng, điểm tương tác
  ui/                             # laptop, điện thoại, bảng, POV, debrief
  locales/                        # VI và EN
tests/e2e/                        # mở game như người chơi
```

**Mỗi loại thông tin chỉ có một chỗ chính.** Kịch bản giữ tình tiết gốc. Dữ liệu vụ án giữ ID và điều kiện máy đọc được. Specs giữ hành vi đã chấp thuận cùng tiêu chí kiểm. `AGENTS.md` chỉ dẫn agent tới tài liệu đúng và nói ai cập nhật trạng thái task, cách trả kết quả, lệnh chung nào đã chạy được. Nếu Kiro đã đọc luật dùng lại component và phạm vi sửa từ đây, prompt cho một task chỉ cần nói *đích đến, file, tiêu chí*. Với Claude Code, kiểm tra project instructions đã nạp ở phiên đang dùng. Khi cần, cho `CLAUDE.md` import đúng một dòng `@AGENTS.md`. [Kiro và AGENTS.md](https://kiro.dev/docs/steering/) · [Claude Code và AGENTS.md](https://code.claude.com/docs/en/memory)

**Steering dùng theo chi phí ngữ cảnh.** `product.md`, `tech.md` và `structure.md` ngắn, dùng cho phiên thường ngày. `behavior.md` là tên tự chọn. Chỉ tạo nếu có quy tắc riêng của Kiro, chẳng hạn cách review spec trước khi chuyển pha. Bốn chế độ là `always`, `fileMatch`, `auto` (đi kèm `description`) và `manual`. Ví dụ frontmatter ở đầu `horror-ui.md`:

```yaml
---
inclusion: fileMatch
fileMatchPattern: ["src/world/**", "src/ui/**"]
---
```

Phần thân ghi các quyết định nhìn thấy được trên màn hình: hiệu ứng áp lực phải xuất hiện đúng nhịp tin nhắn, người chơi đọc được nội dung khi tắt hiệu ứng, luôn có nút quay lại từ vật chứng. Với `pre-submit.md` đặt `inclusion: manual`, gọi `/pre-submit` ở IDE. [Chế độ nạp steering](https://kiro.dev/docs/steering/) · [Manual workflow trên IDE 1.x](https://kiro.dev/docs/hooks/types/)

## 4. Chia spec, chia task và quyết định lúc nào chạy song song

| Feature Spec | Hành vi nghiệm thu | Ví dụ task và quan hệ phụ thuộc |
|---|---|---|
| **S1 · case-engine** | Dữ liệu vụ 1 hợp lệ. Các cách đi hợp lệ dẫn tới đủ kết luận. Mỗi lượt chỉ có một quyết định có hiệu lực | T1 scaffold và lệnh test → T2 schema, state, action, selector + ví dụ chạy → T3 reducer và test thuộc tính. Sau T2 đã commit và ví dụ chạy được, nhánh UI có thể làm với fixture |
| **S2 · investigation-room** | Vào phòng, nhận diện vật thể, mở/đóng chứng cứ, chơi các công cụ, nối đủ ba kết luận. Bàn phím và nút trên UI đều có đường ra | A phòng và camera. B laptop, điện thoại và PIN. C dữ liệu/VI/EN. A/B/C đi song song sau khi thống nhất thành phần nào sở hữu input, ai ghi file case và các action được phép. Bảng suy luận tích hợp sau khi engine cung cấp selector |
| **S3 · rewind-and-debrief** | Cùng phòng đổi trạng thái đúng lúc, người chơi hiểu mình là cô Lan. A/B/C có hệ quả riêng, màn tổng kết và thẻ quy tắc dùng được, restart tạo lượt mới | Kiro nhận chuyển cảnh, POV và quy tắc một quyết định. Claude nhận hiển thị hệ quả, thẻ PNG, song ngữ. E2E cả ba nhánh và smoke public sau tích hợp |

Bắt đầu S1 bằng **Feature Spec → Requirements-First**. Dùng **Analyze Requirements** trước khi duyệt requirements. **Design-First** phù hợp cho một thử nghiệm kỹ thuật camera riêng nếu còn bất định lớn. **Plan mode** hữu ích để khảo sát starter. **Quick Spec** phù hợp tác vụ nhỏ, chẳng hạn xuất thẻ PNG khi nội dung và kích thước đã rõ. **Bugfix Spec** phù hợp cho lỗi có thể tái hiện như đóng điện thoại rồi mất hẳn điều khiển. Vibe với Kiro cho ánh sáng, tiếng mưa và nhịp rung sau khi đã có mốc so sánh. [Spec và chạy task theo đợt](https://kiro.dev/docs/specs/) · [Chọn workflow](https://kiro.dev/docs/specs/best-practices/) · [Analyze Requirements](https://kiro.dev/docs/specs/analyze-requirements/)

**Một task tốt có thể đem cho một người khác kiểm trong vài phút.** Ví dụ, “Bấm E mở điện thoại, di chuyển nhân vật tạm dừng. Sau khi đóng, người chơi có cách chủ động tiếp tục. Gọi lại tương tác không nhân đôi thẻ hoặc điểm”. Tách task nếu phải đồng thời sửa schema dùng chung, gameplay và cả mỹ thuật mới chứng minh được nó xong. Gắn requirement ID, dependency, vùng sửa và cách kiểm cho từng task. Các task phụ thuộc chạy lần lượt. Trong các task độc lập, ưu tiên chạy hai nhánh ghi cùng lúc trên máy bạn để việc review còn theo kịp. [Kiro subagents và ngữ cảnh tách biệt](https://kiro.dev/docs/custom-agents/subagents/) · [Pointer Lock và thao tác người dùng](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API)

**Lát cắt đầu tiên.** Sau hợp đồng T2, Kiro và Claude nối thử sổ → thẻ → bảng → tua ngược → một lựa chọn → debrief bằng dữ liệu kiểm thử nhỏ. Chạy từ một đường dev/test riêng. Các điều kiện của vụ thật vẫn yêu cầu đủ ba kết luận. Chỉ sau khi hai phần nối được mới nhân rộng lên đủ 6 điểm tương tác, 7 thẻ và 3 nhánh. Điều này tránh mất buổi đầu làm xong sáu món đồ đẹp rồi mới phát hiện input không đi qua engine.

### Những điểm cần đưa vào review của S1

1. Tài liệu có dòng diễn tả `SCARE_05` theo `DED_03`, trong khi luồng game yêu cầu đủ ba kết luận. Đề xuất dùng số kết luận thực sự đã giải, cho phép người chơi giải cụm 03 trước. Đủ ba cụm mở nút “Tái dựng vụ án”. Tua ngược đúng một lần khi người chơi bấm.
2. Khi bấm nhầm ở bẫy điện thoại Act 1, cho người chơi đọc phản hồi và quay lại đánh dấu `CLUE_07`. Đảm bảo có đường tới kết thúc từ tình trạng này. Đây là mô phỏng khi điều tra. Hệ quả 20 triệu thật trong câu chuyện thuộc quyết định ở POV.
3. Hồi ức 23:15 đang kể cả sự việc từ những ngày trước. Dùng chuỗi hình ảnh có nhãn ngày cho lần thắng nhỏ, rồi đặt cuộc gọi và quyết định vào đúng 23:15. Sổ ghi PIN 2009 gắn với Minh 22 tuổi có thể gây hiểu nhầm về năm sinh. Có thể giữ nguyên PIN và gọi đó là một ngày kỷ niệm. Để tác giả duyệt trước khi sửa bản truyện.
4. Quyết định thiết kế mới: bỏ countdown 12 giây lúc điều tra và bỏ timeout tự chọn A ở POV. Sức ép đến từ tin nhắn và tiếng rung. Đứng yên giữ nguyên trạng thái, người chơi tự chọn và bấm lặp chỉ ghi ending một lần. Phân biệt “lần này mất thêm 20 triệu” với “300 triệu đã mất trước thời điểm quyết định”. Không suy diễn rằng báo sớm đảm bảo lấy lại tiền.
5. Dùng domain hư cấu `.example` hiển thị trong trình duyệt mô phỏng. Sáu ngón tay, chữ méo và tuổi miền là tín hiệu **cần kiểm chứng**. Trong case, để người chơi đối chiếu nguồn độc lập mô phỏng, hành vi khóa rút tiền và yêu cầu trả trước. Thay con số “99%” trong thẻ giáo dục bằng dấu hiệu và hành động cụ thể. Phân tách tình tiết hư cấu với nguồn cảnh báo thật. Hai nguồn có thể dùng cho debrief: [Bộ Công an, thủ đoạn cho rút khoản nhỏ ban đầu](https://www.bocongan.gov.vn/bai-viet/catp-hai-phong-boc-go-triet-pha-o-nhom-toi-pham-su-dung-cong-nghe-cao-loi-dung-khong-gian-mang-lua-dao-chiem-doat-hon-44-5-ty-dong-1788697801) · [Nhân Dân, cảnh báo mạo danh để lừa lần hai](https://nhandan.vn/canh-bao-thu-doan-mao-danh-bo-cong-an-ho-tro-lay-lai-tien-bi-lua-post804831.html).

## 5. Tính năng Kiro tương ứng với một công việc thật

| Công cụ | Dùng ngay cho việc gì | Kiểm tra thành công |
|---|---|---|
| **Correctness / PBT** | Trong Kiro IDE, yêu cầu sinh chuỗi nhặt lại thẻ, ghép các kết luận theo mọi thứ tự, reset/replay, bấm lựa chọn hai lần. Viết thuộc tính từ requirements và chạy test với fast-check | Mỗi thẻ chỉ được tính một lần. Đủ ba kết luận mới mở nút tái dựng. POV bắt đầu sau thao tác chủ động. Mỗi lượt chỉ ghi ending sau khi người chơi chọn, dù bấm nhiều lần. Ghi seed đã thất bại nếu có. Native Correctness hiện chỉ ở IDE, test TypeScript đã tạo thì chạy được từ terminal |
| **Hooks** | Sau khi có script thật, `PostFileSave` lọc file case và locale để gọi validator ID/đủ khóa VI–EN. `PostTaskExec` chạy typecheck và unit/PBT nhanh sau task Kiro | Cho Kiro sửa thử một bản fixture trên branch, xác nhận hook báo lỗi thực, khôi phục và kiểm lại. File hook chỉ theo thay đổi do agent ở bề mặt hỗ trợ. Claude/Neon chạy cùng lệnh bằng terminal lúc bàn giao. Smoke E2E và build để trước merge/release |
| **Reviewer và playtester** | Reviewer chỉ đọc diff + spec. Playtester dùng quyền đọc và đúng các Playwright MCP tools cần thiết, app đã được người triển khai khởi chạy | Trả bước tái hiện, expected/actual, ảnh hoặc trace. Implementer sửa và reviewer chạy lại. Nếu vướng luật chơi hoặc hai vòng vẫn lặp cùng lỗi, quay về Kiro xử lý nguyên nhân |
| **Context7 đã có** | Hỏi đúng phiên bản R3F/Three/Drei về điều khiển, quản lý vòng đời, dispose tài nguyên | Một quyết định kỹ thuật có dẫn tài liệu, được kiểm trên browser |
| **Playwright MCP đã có** | Kiro chơi qua UI/DOM, xem screenshot của canvas, kiểm Thu thập → Quyết định. Lưu một test E2E chạy lại được trong repo | Trace hoặc ảnh của đúng bước lỗi. Các mesh WebGL không có tên trong accessibility tree trừ khi app cung cấp ngữ nghĩa. Bấm đúng mục tiêu bằng ảnh/tọa độ khi có hỗ trợ, hoặc lộ cùng hành động qua UI truy cập được. Tự chơi vẫn cần cho cảm giác di chuyển |
| **Chrome MCP đã có** | Xem tên/package và danh sách tool. Nếu là Chrome DevTools MCP, dùng chẩn đoán console, request asset, hoặc thu performance trace lúc đổi ánh sáng | Chốt một vấn đề có số liệu hoặc log. Dùng đúng khả năng server đang cài. Đóng bớt phiên browser nếu hai công cụ đang điều khiển cùng một tab |
| **Skill** | Tạo `.kiro/skills/<tên>/SKILL.md` khi có quy trình được lặp, chẳng hạn kiểm playtest input. Khởi đầu bằng một skill thật cần. Tham khảo `threejs-interaction` từ CloudAI-X cho Claude | Có `name` và `description`, agent gọi được skill trong phiên mới. Nếu cần skill trong Kiro custom agent, khai báo `resources` dạng `skill://.kiro/skills/<tên>/SKILL.md` |
| **Powers** | Nếu chọn Netlify và cần tích hợp deploy, dùng Netlify Power cho bản preview và kiểm link. Ghi tác dụng thực nếu có | Preview đã chạy từ build thật và được kiểm ngoài phiên đăng nhập |
| **IDE / CLI / Web / Crew** | IDE cho spec, Correctness và tích hợp. CLI mở ở đúng repo cho phiên terminal. Web hợp với đọc diff hoặc rà bản EN trên nhánh đã push. Crew dành cho trường hợp thực sự muốn làm app/automation riêng | Nếu chỉ dùng IDE và CLI, write-up mô tả đúng hai trải nghiệm đó. Giải Crew riêng yêu cầu ứng dụng Crew và repo của nó |
| **agent-desktop trên laptop** | Tùy chọn khi cần thao tác ngoài trang web, chẳng hạn ghi lại hiện tượng mất focus khi quay lại cửa sổ. Có thể dùng CLI local. Playwright chịu trách nhiệm chính cho kiểm thử web | Đã tái hiện trên đúng máy. Chỉ bật MCP desktop ở phạm vi phù hợp nếu cần, vì agent chạy ở môi trường nào chỉ thấy desktop của môi trường đó |

IDE 1.x dùng `.kiro/hooks/*.json`. `Manual` hook mới không tạo được trong IDE 1.x. Dùng manual steering để gọi quy trình pre-submit. Một Kiro custom agent có thể là `.md` hoặc `.json`. Giới hạn quyền ghi bằng quyền được công cụ thực thi, kiểm trên file thử; lời nhắc “chỉ ghi cases” đơn thuần chưa giới hạn được quyền. MVP đủ dùng một reviewer chỉ đọc trước. Thêm agent khi có đầu việc riêng. [Hooks và trigger](https://kiro.dev/docs/ide/whats-new-v1/hooks/) · [Giới hạn Manual](https://kiro.dev/docs/hooks/types/) · [Correctness](https://kiro.dev/docs/specs/correctness/) · [Custom agents](https://kiro.dev/docs/custom-agents/) · [Kiro Skills](https://kiro.dev/docs/skills/) · [Playwright MCP](https://github.com/microsoft/playwright-mcp) · [agent-desktop](https://github.com/vercel-labs/agent-desktop)

Ví dụ sau dùng khi `npm run check:task` đã tồn tại và chạy thành công trong terminal. Mở Agent Hooks → dấu **+**, mô tả tác vụ và so JSON Kiro tạo với ví dụ. Kiểm bằng cách chạy một task thật trong Specs, rồi xem đầu ra của hook. [Schema chính thức](https://kiro.dev/docs/hooks/)

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "Check completed spec task",
      "trigger": "PostTaskExec",
      "action": { "type": "command", "command": "npm run check:task" }
    }
  ]
}
```

## 6. Giao việc cho Sonnet, Opus, Carbon và Neon

**Kiro giữ spec, tự triển khai luật engine và tích hợp POV. Claude Code là phiên viết code chính cho căn phòng và các tương tác.** Công cụ và model là hai lựa chọn độc lập. Nếu model và mức effort mong muốn có trong Kiro, dùng ngay ở đó. Nếu chỉ có trong Claude Code hoặc môi trường Gemini của bạn, hãy chuyển đúng task qua Git. Ghi lại công cụ thực sự tạo ra từng kết quả. [Kiro subagents](https://kiro.dev/docs/custom-agents/subagents/)

**Bảng 3D nói được gì?** Theo ảnh Arena bạn gửi ngày 02/12, Opus 5.5 Max đạt 1.915, Sonnet 5.5 xHigh 1.868, Carbon High 1.842, Neon xHigh 1.832 và Sonnet 5.5 High 1.817. Arena cho người dùng chơi thử hai bản ẩn danh rồi bình chọn. Trong phân tích của Arena, Sonnet High đặc biệt vượt mức kỳ vọng từ điểm coding tổng quát ở game và mô phỏng 3D. Vì vậy giao Sonnet cả quyền triển khai phòng và tương tác. FPS của phòng, tính đúng của engine và hạn mức thuê bao của bạn cần đo riêng. Các mức USD/task trong ảnh là số của Arena. [Bảng 3D](https://arena.ai/leaderboard/code/webdev/3d) · [Phương pháp và phân tích theo loại tác vụ](https://arena.ai/blog/introducing-the-arena-3d-leaderboard)

| Thời điểm và task | Ai làm | Bằng chứng để chuyển bước |
|---|---|---|
| **S1, sau khi duyệt requirements.** Chốt dữ liệu đi từ thế giới 3D tới engine, thứ tự giải ba cụm, quy tắc restart và lựa chọn cuối. Tách phụ thuộc và chọn vùng sửa | Kiro chủ trì. Dùng **Opus 5.5 Max** cho một lượt thiết kế/phân task tại ranh giới này. Nếu dùng Opus ngoài IDE, Kiro nhận đề xuất, cập nhật spec và tự triển khai reducer + test thuộc tính | Một commit có ví dụ nhặt sổ → HUD nhận thẻ, một test nhặt lặp, một test giải DED_03 trước. Sau đó nhánh phòng có thể bắt đầu |
| **S2, dựng phòng khối.** Phòng khách, bàn, raycast mở sổ, đi lại, đóng sổ rồi đi tiếp | **Claude Code · Sonnet 5.5 High** dựng bản đầu. Giữ control và collision đơn giản | Người chơi tự tìm được bàn, đọc sổ, đóng overlay, di chuyển tiếp. Chụp từ cửa và tại bàn ở cùng độ phân giải |
| **S2, hoàn thiện cảnh sẽ quay.** Bố cục dẫn mắt, ánh sáng, vật liệu, tín hiệu tương tác và hai trạng thái căn phòng | **Claude Code · Sonnet 5.5 xHigh**. **Carbon High** có thể nhận hẳn nhánh `src/world/` khi thiếu quota hoặc khi muốn thử một cách dựng cảnh khác dựa trên cùng ảnh | So ảnh cùng camera ở 23:40 và 23:15, đo độ mượt trên máy demo, kiểm còn đọc được vật chứng. Kiro quyết định nhận bản nào |
| **S2, laptop, điện thoại, bảng suy luận, VI/EN.** Nhận action và selector ở commit đã chốt | **Sonnet High** mặc định. **Neon xHigh** có thể tiếp quản trọn một mini-app, ví dụ PIN → chat → CLUE_07 → trở lại phòng. Carbon cũng nhận được nếu sẵn quota | Từ UI thật, bấm nhầm vẫn có đường lấy thẻ 07. Test chạy lại được. Agent bàn giao branch/commit thay vì chỉ nhận xét hình ảnh |
| **S3, rewind và ending.** DED_03 có thể hoàn thành sớm, đổi POV cần đúng một lần, người chơi tự chọn ending, bấm lặp chỉ ghi một kết quả | **Kiro** triển khai luồng đổi vai. Gọi **Opus Max** nếu phải giải quyết xung đột luật hoặc lỗi chạy qua engine, input và UI. **Sonnet xHigh** nhận phần hình/âm ở nhánh trình bày sau khi có sự kiện chuyển pha | Test các thứ tự giải, ca bấm lựa chọn hai lần và restart. Chơi lại đủ A/B/C từ bản đã ghép |
| **Trước merge hoặc demo.** Review độc lập một lỗi còn nghi hoặc đoạn diff có rủi ro cao | Kiro reviewer mặc định. **Astra** chỉ dùng tùy chọn cho một lượt review chỉ đọc, đầu vào gồm diff nhỏ, requirement và test/trace. Người đang viết nhận lại việc sửa | Reviewer trả vị trí, cách tái hiện và ảnh hưởng; kiểm lại trên cùng ca sau khi sửa |

Phân Carbon cho cảnh và Neon cho mini-app là mặc định vận hành có thể đổi theo quota. Kiểm bản bàn giao theo cùng tiêu chí với Sonnet. Khi tiếp quản giữa chừng, người giao commit phần dở lên **nhánh task**, ghi rõ commit cuối chạy xanh, test đang đỏ và thao tác kế tiếp. Người nhận mở đúng HEAD đó, tái hiện trước khi sửa. Mỗi nhánh chỉ có một người ghi tại một thời điểm.

**Khi nào đáng viết thêm spec?** Giữ ba Feature Spec ở phần 4. Nếu một task đổi câu trả lời cho “người chơi được làm gì, khi nào, hậu quả nào?”, cập nhật đúng `requirements.md` hoặc `design.md` của spec sở hữu luật đó. Ví dụ, cửa sổ điện thoại chồng lên cảnh 3D chỉ cần thêm một đoạn vào design về bên sở hữu input, ba hành vi kiểm được và một ca bấm Esc. Task độc lập còn mơ hồ có thể dùng Quick Spec khi việc tạo requirements/design/tasks một lượt tiết kiệm trao đổi. Lỗi có trace, liên quan nhiều lớp và dễ tái phát thích hợp cho Bugfix Spec. Đổi màu đèn, khoảng cách chữ hoặc vị trí ghế chỉ cần task hiện có, ảnh trước/sau và một lần chơi thử. [Chọn loại spec](https://kiro.dev/docs/specs/best-practices/) · [Quick Spec](https://kiro.dev/docs/specs/quick-spec/) · [Bugfix Spec](https://kiro.dev/docs/specs/bugfix-specs/)

**Cách bàn giao.** Sau commit hợp đồng đầu tiên, mở terminal Claude ở worktree trỏ đúng commit đó. Ví dụ từ repo chính: `git worktree add -b feat/room ../kiroween-room HEAD`. Mở Kiro ở repo chính, Claude ở `../kiroween-room`. Khi mở một nhánh thứ hai, chọn cùng base nếu hai task độc lập. Mỗi nhánh chỉ chạm vùng đã nhận. Kiro tích hợp lần lượt, chạy các test dùng chung sau mỗi lần ghép, rồi cập nhật `tasks.md`. Thay đổi schema dùng chung quay về người giữ S1 trước khi các nhánh tiếp tục.

| Trường bàn giao | Ví dụ cho task mở điện thoại |
|---|---|
| ID, base, chủ trách nhiệm | S2–B1, commit thật từ `git rev-parse --short HEAD`, Claude Code |
| Context tối thiểu | Mục điện thoại của truyện, requirement PIN, thiết kế input, action và selector ở commit trên |
| Vùng được sửa | `src/ui/phone/**` và test của tính năng. World nhận callback qua hợp đồng |
| Phải chứng minh | Chưa đọc sổ → gợi ý; mở đúng PIN → xem chat; bấm nhầm → quay lại lấy thẻ 07; đóng → trở lại phòng |
| Khi trả việc | Branch/commit, file thay, lệnh và kết quả thực, cách cho reviewer tự tái hiện, một điểm còn mở |

### Điều phối theo cửa sổ quota và điều kiện xong MVP

Đầu mỗi lượt làm việc, Kiro đọc tasks.md, Git và kết quả test gần nhất rồi trả ba dòng: việc Kiro tự làm, việc sẵn sàng giao ra ngoài, việc đang chờ kèm lý do. Với mỗi task sẵn sàng, ghi mã, model/effort, phụ thuộc đã ghép, vùng file, một hành vi nghiệm thu và người nhận nếu phải bàn giao. Kiro giữ checklist tích hợp. Chỉ một agent ghi trên mỗi nhánh task.

| Mốc sản phẩm | Việc Kiro giữ | Việc có thể giao |
|---|---|---|
| Có một vật thể chơi được | Contract, reducer và test nhặt trùng | Sonnet High ghép sổ vào phòng khối |
| Có vòng điều tra | Kiểm dữ liệu, mở khóa PIN, luật ba kết luận | Sonnet dựng phòng và bảng, Neon có thể nhận riêng điện thoại |
| Có một vụ trọn vẹn | Nút tái dựng, đổi vai, lựa chọn chủ động, restart | Sonnet xHigh hoặc Carbon làm hai trạng thái phòng, Neon làm debrief |
| Sẵn sàng demo | Ghép các nhánh, chạy test và smoke public | Sửa lỗi playtest theo vùng sở hữu, kiểm VI/EN và thẻ gia đình |

Claude Code dùng thuê bao có hạn mức phiên năm giờ và hạn mức tuần; nhiều terminal cùng tài khoản chia sẻ hạn mức. Xem /status và thời điểm reset trên tài khoản. Các mốc trên có thể trải qua nhiều cửa sổ. Dành đầu cửa sổ cho task đang chặn người khác. Nếu quota còn ít, chốt một commit và bàn giao HEAD, commit xanh gần nhất, lệnh kiểm, lỗi còn mở và bước tiếp. Khi quota trở lại chỉ nạp những file liên quan task. [Hướng dẫn hạn mức Claude](https://support.claude.com/en/articles/11145838-using-claude-code-with-your-pro-or-max-plan)

Hoàn thành MVP khi bản public cho người mới tự chơi hết vụ thật: đủ 7 manh mối và 3 kết luận, chủ động tái dựng, chọn A/B/C, xem hệ quả và thẻ gia đình, chơi lại được. Kiểm đủ ba kết quả, VI/EN, đọc chậm không tự kết thúc, thao tác lặp không nhân thẻ hoặc ending. Đóng phạm vi sau khi các tiêu chí này đạt. Nộp bài là mốc riêng ở phần 9.

## 7. Hai repo mẫu và hai đội thắng đã làm gì

| Nguồn | Điều nên mang vào Đêm Xé Sổ |
|---|---|
| **AbdulHadi1010/kiro-hackathon-kit** | Starter hỏi điều còn thiếu rồi tạo steering, reviewer và spec đầu. Vibe kit bổ sung hook theo stack. Bạn đã chốt game và có ba MCP, nên chỉ lấy cách phỏng vấn ngắn, tạo reviewer và kiểm sau mỗi task. [README](https://github.com/AbdulHadi1010/kiro-hackathon-kit/blob/main/README.md) |
| **coleam00/dynamous-kiro-hackathon** | Nhịp nạp context → lập kế hoạch tính năng → thực hiện → review (`@prime`, `@plan-feature`, `@execute`, `@code-review` trong template). Với repo này, chuyển nhịp đó thành spec native và gói bàn giao. Lệnh có tiền tố @ thuộc template. [README](https://github.com/coleam00/dynamous-kiro-hackathon) |
| **InteractionKit, hạng nhất toàn cuộc 2025** | Nhóm mô tả hook nối gesture mới vào nhiều chỗ, steering giữ ranh giới kiến trúc, Context7 tra API khi làm computer vision. Tương ứng ở game của bạn là thêm một clue rồi kiểm ngay ID, tham chiếu từ kết luận và bản dịch. [Bài dự thi và giải thưởng](https://devpost.com/software/kiro-interactionkit) |
| **SpookBnB, hạng ba toàn cuộc 2025** | Họ dùng spec và steering qua nhiều phiên, vibe các chi tiết tương tác và dùng hook xử lý nhu cầu ngôn ngữ. Phần horror làm thay đổi cách người chơi sử dụng giao diện. Với bạn, tiếng gõ cửa và điện thoại rung có lý do vì người chơi đang bị ép quyết định. [Cách đội xây game và kết quả](https://devpost.com/software/spookbnb-when-dark-mode-gets-truly-dark) |

## 8. Prompt, dùng đúng lúc

Đọc mỗi prompt sau khi biết đầu ra dùng để làm gì. **Chỉ A và B dùng ngay**, ở hai cửa sổ. Các prompt còn lại mở khi đã đạt mốc ghi bên dưới. Mỗi prompt giao một công việc. Quy ước bền vững nằm trong repo.

### A · Kiro IDE, chat trong repo chính, ngay khi đặt file truyện

> Đọc cấu trúc repo hiện tại và docs/story/case-01-dem-xe-so.md. Đây là kịch bản đã duyệt. Repo chưa có mã ứng dụng, đã có ba MCP. Kiểm tên và khả năng thực tế của chúng, giữ cấu hình đang hoạt động. Cho tôi bản tóm tắt một lượt chơi trong sáu dòng, nêu tối đa ba quyết định thực sự cần tôi duyệt và cho biết mỗi quyết định ảnh hưởng người chơi thế nào. Dùng mặc định một phòng 3D góc nhìn thứ nhất với overlay React. Tạo steering product, tech, structure ngắn và một AGENTS.md dùng chung nếu còn thiếu. Dẫn tới kịch bản thay vì chép lại. Lập thứ tự case-engine, investigation-room, rewind-and-debrief và giải thích phụ thuộc. Dừng ở mốc sẵn sàng mở Feature Spec case-engine trong panel. Chưa viết game.

### B · Claude Code với Sonnet High, cùng lúc, chỉ khảo sát

> Khảo sát khung phòng web 3D cho docs/story/case-01-dem-xe-so.md. So sánh tối đa hai đường: Vite React TypeScript + R3F/Drei với phòng dựng hình khối, và một starter FPS nhỏ có nguồn/giấy phép kiểm chứng. Xem Three.js PointerLockControls, Kenney Furniture Kit, CloudAI-X/threejs-skills với riêng phần interaction. Trả một bảng ghi URL, giấy phép, phiên bản tương thích, dependency, phần định tái sử dụng, và phần ta vẫn phải tự làm. Đề xuất phương án ít việc nhất để trong 60–90 phút có đi tới sổ, mở overlay, thoát an toàn và nhặt một thẻ. Chỉ đọc, chưa cài, chưa sửa repo. Nếu không tìm được starter tốt hơn phòng dựng hình khối, chọn phương án đó.

### C · Kiro IDE, Specs → New Feature Spec → Requirements-First

> Tạo case-engine từ kịch bản đã duyệt và steering của repo. Viết requirements có ID, mô tả hành vi người chơi quan sát được. Làm rõ điều kiện mở nút tái dựng sau đủ ba kết luận bất kể thứ tự, quay lại lấy CLUE_07 sau bẫy, một lựa chọn cuối mỗi lượt và restart xóa tiến độ lượt đó. Giữ ID và tổ hợp thẻ của bản duyệt. Xác định thuộc tính kiểm được bằng fast-check. Phân biệt yêu cầu sản phẩm với đề xuất đổi thiết kế. Chỉ làm requirements và chờ tôi duyệt.

**Khi hiện requirements**, chọn Analyze Requirements rồi nhắn: “Đối chiếu với các mục 6–10 của truyện. Cho tôi các mâu thuẫn có ví dụ cụ thể, đề xuất sửa nhỏ nhất và ảnh hưởng lên bản quay. Sửa phần đã thống nhất, giữ điểm cần tác giả quyết định riêng.” Khi bạn đồng ý, bấm tiếp sang design. Đọc ví dụ producer/consumer trước khi duyệt design, rồi mới tạo tasks.

### D · Kiro và Opus Max sau khi duyệt requirements

> Đọc requirements đã duyệt của spec hiện tại, các đoạn truyện được tham chiếu và cây repo. Thiết kế contract nhỏ nhất giữa world, UI và engine bằng ba ví dụ: nhặt sổ, nhặt lặp, đổi POV. Đánh dấu phần luật cần Kiro tự triển khai. Dừng để tôi duyệt design. Khi được duyệt, cập nhật tasks.md ngay trong spec. Mỗi dòng ghi ID, requirement, phụ thuộc, đường dẫn sở hữu, công cụ/model + effort, đầu ra để nghiệm thu. Xếp đợt đầu tới một commit chạy được và chỉ ra nhánh nào có thể mở song song sau mốc đó. Ưu tiên Sonnet High cho vòng viết thường, xHigh cho cảnh 3D quan trọng. Carbon hoặc Neon có thể nhận hẳn một nhánh. Dành Opus Max cho thiết kế liên phần hoặc lỗi có trace; Astra chỉ review khi cần. Dùng spec hiện có trừ khi một đặc tả riêng giải quyết được rủi ro cụ thể. Trả cho tôi task Kiro bắt đầu và một gói bàn giao ngắn cho người viết phòng.

### E · Sonnet, Carbon hoặc Neon trong worktree, sau khi Kiro trả contract

> Nhận task <ID> ở commit <BASE>. Đọc <requirements, mục design, ví dụ sự kiện> và ví dụ mẫu đã chạy. Bạn phụ trách <vùng file>. Thực hiện <một hành vi người chơi> qua entry point bình thường. Điều kiện xong là <các kết quả nhìn thấy được>. Nếu contract thiếu, gửi một ví dụ bị chặn về Kiro trước khi sửa file dùng chung. Khi bàn giao, ghi branch/commit, lệnh đã chạy kèm kết quả, cách tự chơi thử và rủi ro còn lại.

Ví dụ điền hành vi: “Từ cửa phòng đi tới bàn, mở sổ, đọc được manh mối, đóng sổ và đi tiếp”. Nếu đổi sang Carbon/Neon giữa task, bổ sung: “HEAD bàn giao là <commit>, commit cuối chạy xanh là <commit>, thao tác đang lỗi là <bước>. Tái hiện trước, tiếp tục trên nhánh hiện có và trả kết quả theo cùng điều kiện nghiệm thu.” Với nhiệm vụ nhận xét hình ảnh chỉ đọc, đưa hai ảnh chụp cùng góc, kích thước màn hình và yêu cầu chỉ rõ vị trí chữ/đạo cụ có vấn đề.

### F · Kiro, khi có validator, test và bản dev chạy được

> Liệt kê các npm script đang chạy được. Tạo hook workspace tương thích bản IDE đang dùng. Khi agent sửa case hoặc locale, chạy bộ kiểm schema, tham chiếu clue và đủ khóa VI/EN. Sau mỗi spec task chạy nhóm test nhanh. Chứng minh hook file bằng một thay đổi có thể hoàn tác và ghi kết quả thực. Tạo reviewer chỉ đọc. Nếu cần browser, thêm playtester dùng đúng Playwright MCP đã cài, giả định dev server được triển khai viên mở sẵn. Kiểm tra quyền bằng tác vụ vô hại. Tạo pre-submit dưới dạng manual steering gọi các lệnh build và smoke hiện có.

### G · Kiro, sau khi engine và room được nối

> Giao reviewer đối chiếu diff <BASE>..<HEAD> với tiêu chí <ID>. Chơi lại luồng <bước tái hiện> ở browser. Với canvas, đối chiếu ảnh trước/sau và cùng một hành động qua HUD khi cần. Trả finding theo hành vi mong đợi/thực tế, nơi xảy ra, mức ảnh hưởng. Reviewer chỉ đọc. Implementer sửa lỗi có bằng chứng, reviewer chạy lại cùng ca và ghi kết quả. Nếu cần đổi nghĩa yêu cầu, chuyển về chủ spec. Với refactor, chỉ nêu hoặc sửa chỗ trùng cụ thể đang gây sai lệch giữa hai màn hình trong phạm vi task.

### H · Kiro, khi có bản build end-to-end

> So sánh bản chơi được với kịch bản và tiêu chí nộp Kiroween 2026. Dùng bằng chứng hiện có để soạn nháp tiếng Anh docs/KIRO_USAGE.md, mỗi mục gồm vấn đề, tính năng Kiro dùng, phát hiện hoặc quyết định thật, ảnh/test/commit và ảnh hưởng đến game. Ghi riêng phần Claude Code, Gemini hoặc Codex thực sự làm. Nếu thiếu bằng chứng hãy để ô trống có câu hỏi. Đề xuất trình tự quay 2 phút 40 giây ưu tiên một quyết định có hệ quả và một ví dụ Kiro thay đổi sản phẩm.

## 9. Chốt nộp theo giờ Việt Nam

| Mốc đề xuất | Đầu ra |
|---|---|
| **02/12** | Kịch bản trong repo, steering, S1 và contract, phòng khối, một vòng chơi nhỏ đi xuyên suốt |
| **03/12** | Đủ 7 thẻ/3 kết luận/3 nhánh; EN và VI cho luồng chính; có preview public; hai người chơi mới thử nếu tìm được. Hỏi họ “Vì sao cô Lan thấy lời đề nghị rất đáng tin?” và “Bạn sẽ làm gì ở phút cuối?”. Ghi số người và câu trả lời thực |
| **04/12, ban ngày** | Sửa chỗ người chơi kẹt, chạy test, rà chữ ở 1366×768, tắt hiệu ứng để chơi lại, kiểm URL public từ cửa sổ riêng tư. Chốt footage và README |
| **04/12, 22:00** | Mốc nộp nội bộ. Hạn BTC là **05:00 sáng thứ Bảy 05/12/2026** giờ Việt Nam, tương ứng 14:00 PST ngày 04/12 |

**Category đề xuất: Costume Contest.** Năm tiêu chí Impact, Technological Implementation, Design, Innovation/Idea và Presentation có trọng số 20% mỗi mục. Để có cơ sở cho từng mục, quay một khó khăn thực tế trong gia đình, một quyết định có chứng cứ của Kiro, một cảnh chuyển vai rõ ràng, khoảnh khắc nhập vai có lựa chọn, và một lượt chơi chạy từ đầu đến hệ quả. Nếu cần cắt, bỏ shader phức tạp, bớt scare hoặc đồ trang trí trước. Giữ vòng điều tra, đổi POV, ba kết quả và bản EN chơi được. Hạng mục Best Student Project yêu cầu tất cả thành viên đội đều là sinh viên và cung cấp thông tin theo form.

**Mốc quay gợi ý — 2:40.** 0:00–0:15 câu hỏi về 20 triệu. 0:15–0:55 điều tra hai vật chứng. 0:55–1:20 ghép bảng và tua ngược. 1:20–1:55 cuộc gọi của Minh, lựa chọn và hệ quả. 1:55–2:25 một ví dụ đã kiểm chứng về spec, PBT hoặc MCP. 2:25–2:40 thẻ quy tắc và URL chơi. Có thể cắt dựng từ một lượt chơi thật dài 6–10 phút. Ghi chú chuyển đoạn nếu cần để giám khảo hiểu thời gian đã được rút ngắn.

**Hồ sơ nộp:** URL game hoạt động, GitHub public có mã nguồn/asset/hướng dẫn và license open source được GitHub nhận diện, commit `.kiro/` ở root, không ignore thư mục hay thư mục con; rà cấu hình để không commit secret. Ghi xuất xứ starter, assets và phần có sẵn. YouTube public dưới 3 phút, text description, testing instructions, write-up sử dụng Kiro và bản tiếng Anh theo thể lệ. Duy trì bản public suốt kỳ chấm. [Thể lệ 2026, tiêu chí và yêu cầu ngôn ngữ](https://kiroween.devpost.com/rules)

**Mẫu một dòng bằng chứng để điền khi làm**: “Ngày/commit — trước đó người chơi gặp ___ ở bước ___ — dùng tính năng Kiro ___ — quan sát ___ — sửa/quyết định ___ — test/ảnh ___ — công cụ và tác giả thực hiện ___.” Nếu PBT chưa tìm ra lỗi, ghi đúng thuộc tính đã kiểm và phạm vi đã chạy. Nếu chưa playtest trên máy thật, giữ trạng thái đó là chưa kiểm.