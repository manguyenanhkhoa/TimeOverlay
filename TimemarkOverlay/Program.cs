using Microsoft.AspNetCore.Http.Features;
using TimemarkOverlay.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddRazorPages();
builder.Services.AddSingleton<FfmpegService>();

// Cho phép upload video lớn
builder.Services.Configure<FormOptions>(o =>
{
    o.MultipartBodyLengthLimit = long.MaxValue;
    o.ValueLengthLimit = int.MaxValue;
});
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = null);

var app = builder.Build();

app.UseStaticFiles();
app.UseRouting();
app.MapRazorPages();

// Kiểm tra FFmpeg đã sẵn sàng chưa
app.MapGet("/api/health", async (FfmpegService ff) =>
{
    var (ok, info) = await ff.CheckAsync();
    return Results.Json(new { ok, info });
});

// Tự tải FFmpeg về thư mục tools/ (Windows)
app.MapPost("/api/ffmpeg/install", async (FfmpegService ff, CancellationToken ct) =>
{
    var (ok, info) = await ff.InstallAsync(ct);
    return Results.Json(new { ok, info });
});


// Crop + Trim + Mute độc lập với chế độ Timemark.
app.MapPost("/api/clip/export", async (HttpContext ctx, FfmpegService ff, CancellationToken ct) =>
{
    if (!ctx.Request.HasFormContentType)
        return Results.BadRequest("Yêu cầu không hợp lệ.");

    var form = await ctx.Request.ReadFormAsync(ct);
    var video = form.Files.GetFile("video");
    if (video is null || video.Length == 0)
        return Results.BadRequest("Vui lòng chọn video.");

    static double ReadNumber(IFormCollection form, string key, double fallback)
        => double.TryParse(form[key].ToString(), System.Globalization.NumberStyles.Float,
            System.Globalization.CultureInfo.InvariantCulture, out var value) ? value : fallback;

    double start = Math.Max(0, ReadNumber(form, "start", 0));
    double end = ReadNumber(form, "end", start + 1);
    if (!double.IsFinite(start) || !double.IsFinite(end) || end <= start)
        return Results.BadRequest("Khoảng thời gian cắt video không hợp lệ.");

    double x = Math.Clamp(ReadNumber(form, "cropX", 0), 0, 0.99);
    double y = Math.Clamp(ReadNumber(form, "cropY", 0), 0, 0.99);
    double width = Math.Clamp(ReadNumber(form, "cropW", 1), 0.01, 1 - x);
    double height = Math.Clamp(ReadNumber(form, "cropH", 1), 0.01, 1 - y);
    if (width < 0.015 || height < 0.015)
        return Results.BadRequest("Vùng crop quá nhỏ. Hãy chọn lại vùng hình.");
    bool mute = bool.TryParse(form["mute"], out var muteValue) && muteValue;

    var dir = Path.Combine(Path.GetTempPath(), "tmx_clip_" + Guid.NewGuid().ToString("N"));
    Directory.CreateDirectory(dir);
    ctx.Response.OnCompleted(() =>
    {
        try { Directory.Delete(dir, true); } catch { }
        return Task.CompletedTask;
    });

    var ext = Path.GetExtension(video.FileName);
    if (string.IsNullOrWhiteSpace(ext) || ext.Length > 8) ext = ".mp4";
    var inPath = Path.Combine(dir, "input" + ext);
    var outPath = Path.Combine(dir, "clip_output.mp4");

    await using (var fs = File.Create(inPath))
        await video.CopyToAsync(fs, ct);

    var (ok, log) = await ff.RenderClipAsync(
        inPath, outPath, start, end - start, x, y, width, height, mute, ct);

    if (!ok || !File.Exists(outPath))
        return Results.Problem(detail: log, statusCode: 500, title: "Không thể xử lý clip bằng FFmpeg");

    var stream = new FileStream(outPath, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, true);
    return Results.File(stream, "video/mp4", "clip_output.mp4");
});

// Nhận video + ảnh overlay (PNG trong suốt do trình duyệt vẽ) -> ghép bằng FFmpeg -> trả mp4
app.MapPost("/api/export", async (HttpContext ctx, FfmpegService ff, CancellationToken ct) =>
{
    if (!ctx.Request.HasFormContentType)
        return Results.BadRequest("Yêu cầu không hợp lệ.");

    var form = await ctx.Request.ReadFormAsync(ct);
    var video = form.Files.GetFile("video");
    var overlay = form.Files.GetFile("overlay");
    if (video is null || overlay is null)
        return Results.BadRequest("Thiếu video hoặc ảnh overlay.");

    var ratio = form["ratio"].ToString();          // "3:4" | "9:16"
    var fit = form["fit"].ToString();              // "cover" | "contain"
    int width = int.TryParse(form["width"], out var w) && (w == 720 || w == 1080) ? w : 1080;
    int height = ratio == "3:4" ? width * 4 / 3 : width * 16 / 9;
    bool cover = fit != "contain";

    var dir = Path.Combine(Path.GetTempPath(), "tmx_" + Guid.NewGuid().ToString("N"));
    Directory.CreateDirectory(dir);
    ctx.Response.OnCompleted(() =>
    {
        try { Directory.Delete(dir, true); } catch { /* bỏ qua */ }
        return Task.CompletedTask;
    });

    var ext = Path.GetExtension(video.FileName);
    if (string.IsNullOrWhiteSpace(ext) || ext.Length > 8) ext = ".mp4";
    var inPath = Path.Combine(dir, "input" + ext);
    var ovPath = Path.Combine(dir, "overlay.png");
    var outPath = Path.Combine(dir, "output.mp4");

    await using (var fs = File.Create(inPath)) await video.CopyToAsync(fs, ct);
    await using (var fs = File.Create(ovPath)) await overlay.CopyToAsync(fs, ct);

    var (ok, log) = await ff.RenderAsync(inPath, ovPath, outPath, width, height, cover, ct);
    if (!ok || !File.Exists(outPath))
        return Results.Problem(detail: log, statusCode: 500, title: "FFmpeg lỗi");

    var stream = new FileStream(outPath, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, true);
    return Results.File(stream, "video/mp4", "timemark_output.mp4");
});

app.Run();
