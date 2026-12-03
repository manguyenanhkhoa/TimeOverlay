# Timemark Overlay (ASP.NET Core Razor Pages)

Ứng dụng ASP.NET Core Razor Pages có hai chế độ độc lập: **Chỉnh clip** (Crop, Trim, Mute) và **Timemark** (chèn giờ – ngày – địa chỉ). Có xem trước trực tiếp trước khi xuất.

## Yêu cầu
1. **.NET 10 SDK** (kiểm tra: `dotnet --version`). Dự án hiện đặt `TargetFramework` là `net10.0`.
2. **FFmpeg** (dùng cho Crop/Trim/Mute và ghép Timemark chất lượng cao):
   - Cách dễ nhất (Windows): mở app, nếu thấy cảnh báo thiếu FFmpeg thì bấm **"Tải FFmpeg tự động"** (app tự tải về thư mục `tools/`).
   - Hoặc tự chép `ffmpeg.exe` vào thư mục `tools/` (không cần chạy lại app).
   - Hoặc đặt đường dẫn đầy đủ trong `appsettings.json` → `FFmpeg:Path`.
3. Internet khi mở trang lần đầu (tải font từ Google Fonts), hoặc dùng font tự host (xem `wwwroot/fonts/README.txt`).

## Chạy
```
dotnet run
```
hoặc bấm đúp `run.bat`. (Giải nén vào một thư mục RIÊNG, không để chung với project khác có file .csproj.) Mở http://localhost:5080

## Cách dùng

### Chỉnh clip
1. Chọn / kéo thả video.
2. Kéo trực tiếp trên khung preview để chọn vùng **Crop**; có preset tự do, 16:9, 9:16 và 1:1.
3. Nhập thời điểm **Trim** bắt đầu và kết thúc (giây).
4. Bật **Mute** nếu muốn loại bỏ hoàn toàn âm thanh.
5. Bấm **Xuất clip đã chỉnh**. Các thao tác được kết hợp trong một lần xử lý FFmpeg; video gốc không bị thay đổi.

### Timemark
1. Chuyển sang mục **Timemark** ở sidebar.
2. Nhập địa chỉ, chọn ngày giờ (tự lấy theo thời điểm file được ghi, có nút "Bây giờ").
3. Chọn khung **3:4** hoặc **9:16**, kiểu **Cắt lấp đầy** hoặc **Giữ nguyên + viền đen**, độ phân giải 720p/1080p.
4. Xem trước → bấm **Xuất video có Timemark** → xem lại kết quả → **Tải video về** (mp4, H.264 + AAC).

Hai chế độ dùng chung video nguồn nhưng có bảng điều khiển và thao tác xuất riêng.

## Cách đảm bảo không lệch
- Chữ được vẽ bằng canvas với số đo lấy từ ảnh mẫu, **neo từ đáy khung**, nên 3:4 và 9:16 giống nhau.
- Khối giờ có chiều rộng cố định → thanh vàng và cột ngày luôn đứng yên.
- Địa chỉ tối đa 2 dòng, dòng 1 và dòng 2 có vị trí cố định. Địa chỉ dài tự thu nhỏ chữ (tới mức tối thiểu), vẫn dài thì cắt bằng "…". Địa chỉ ngắn chỉ ở dòng 1.
- Ảnh xem trước **chính là** ảnh PNG gửi lên server để ghép, nên xuất ra giống hệt xem trước.

## Tinh chỉnh
Mọi toạ độ, cỡ chữ, màu nằm ở đầu file `wwwroot/js/overlay.js` (đối tượng `L`, `COLOR_YELLOW`, `FONT_TIME`, `FONT_TEXT`).
Ngày + địa chỉ dùng **Roboto Condensed**, cỡ chữ tự canh theo bề rộng đo từ ảnh mẫu.
Chữ giờ chọn trong ô **Font chữ giờ** (League Gothic, Antonio, Bebas Neue, Oswald, Roboto Condensed); bề rộng khối giờ tự khớp theo `timeW`.
Thêm font giờ khác: thêm vào `TIME_FONTS` trong `overlay.js`, thêm `<option>` trong `Index.cshtml` và link Google Fonts trong `_Layout.cshtml`.


## Cập nhật vào project đang có
1. Giải nén ZIP vào một thư mục tạm.
2. Mở PowerShell tại thư mục vừa giải nén.
3. Chạy `.\Apply-Upgrade.ps1` để chép source mới vào `TimemarkRazor\TimemarkOverlay`.
   Có thể truyền đường dẫn khác: `.\Apply-Upgrade.ps1 -ProjectPath "D:\DuAn\TimemarkOverlay"`.
4. Script chỉ ghi đè/copy file ứng dụng; không xóa `tools`, `bin`, `obj`, `.git` hoặc `.gitignore` của repository.
