using System.IO.Compression;
using System.Diagnostics;
using System.Text;

namespace TimemarkOverlay.Services;

public class FfmpegService
{
    private readonly string _configured;
    private readonly string _toolsDir;
    private static readonly string[] WinUrls =
    {
        "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip",
        "https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip"
    };

    public FfmpegService(IConfiguration cfg, IWebHostEnvironment env)
    {
        var configured = cfg["FFmpeg:Path"];
        _configured = string.IsNullOrWhiteSpace(configured) ? "ffmpeg" : configured;
        _toolsDir = Path.Combine(env.ContentRootPath, "tools");
    }

    private string ExeName => OperatingSystem.IsWindows() ? "ffmpeg.exe" : "ffmpeg";

    private string GetPath()
    {
        if (_configured != "ffmpeg") return _configured;
        var local = Path.Combine(_toolsDir, ExeName);
        return File.Exists(local) ? local : "ffmpeg";
    }

    // Tự tải FFmpeg về thư mục tools/ (chỉ Windows)
    public async Task<(bool ok, string info)> InstallAsync(CancellationToken ct)
    {
        if (!OperatingSystem.IsWindows())
            return (false, "Hãy cài FFmpeg bằng trình quản lý gói: macOS 'brew install ffmpeg', Linux 'sudo apt install ffmpeg'.");

        Directory.CreateDirectory(_toolsDir);
        var errors = new List<string>();

        foreach (var url in WinUrls)
        {
            var tmpZip = Path.Combine(Path.GetTempPath(), "ffmpeg_dl_" + Guid.NewGuid().ToString("N") + ".zip");
            try
            {
                using var http = new HttpClient { Timeout = TimeSpan.FromMinutes(15) };
                http.DefaultRequestHeaders.UserAgent.ParseAdd("TimemarkOverlay/1.0");
                using (var resp = await http.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, ct))
                {
                    resp.EnsureSuccessStatusCode();
                    await using var src = await resp.Content.ReadAsStreamAsync(ct);
                    await using var dst = File.Create(tmpZip);
                    await src.CopyToAsync(dst, ct);
                }

                using var zip = ZipFile.OpenRead(tmpZip);
                var entry = zip.Entries.FirstOrDefault(e =>
                    e.FullName.EndsWith("/bin/ffmpeg.exe", StringComparison.OrdinalIgnoreCase));
                if (entry is null)
                {
                    errors.Add(url + ": không thấy ffmpeg.exe trong file zip");
                    continue;
                }
                entry.ExtractToFile(Path.Combine(_toolsDir, ExeName), true);

                var (ok, info) = await CheckAsync();
                if (ok) return (true, info);
                errors.Add(url + ": " + info);
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                errors.Add(url + ": " + ex.Message);
            }
            finally
            {
                try { File.Delete(tmpZip); } catch { }
            }
        }

        return (false, string.Join(" | ", errors) +
            " | Bạn có thể tự tải ffmpeg.exe rồi chép vào thư mục tools/.");
    }

    public async Task<(bool ok, string info)> CheckAsync()
    {
        try
        {
            var (code, stdout, stderr) = await RunAsync(new[] { "-hide_banner", "-version" }, CancellationToken.None);
            if (code != 0) return (false, stderr);
            var first = stdout.Split('\n').FirstOrDefault()?.Trim() ?? "ffmpeg";
            return (true, first);
        }
        catch (Exception ex)
        {
            return (false, ex.Message);
        }
    }

    public async Task<(bool ok, string log)> RenderAsync(
        string input, string overlayPng, string output, int w, int h, bool cover, CancellationToken ct)
    {
        string fitChain = cover
            ? $"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h}"
            : $"scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:black";

        string filter = $"[0:v]{fitChain},setsar=1,format=yuv420p[bg];[bg][1:v]overlay=0:0:format=auto,format=yuv420p[v]";

        var args = new[]
        {
            "-y", "-hide_banner", "-nostdin", "-loglevel", "error",
            "-i", input,
            "-i", overlayPng,
            "-filter_complex", filter,
            "-map", "[v]", "-map", "0:a?",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
            "-c:a", "aac", "-b:a", "160k",
            "-movflags", "+faststart",
            output
        };

        try
        {
            var (code, _, stderr) = await RunAsync(args, ct);
            return (code == 0, stderr);
        }
        catch (Exception ex)
        {
            return (false, "Không chạy được FFmpeg: " + ex.Message);
        }
    }


    public async Task<(bool ok, string log)> RenderClipAsync(
        string input, string output, double start, double duration,
        double x, double y, double width, double height, bool mute, CancellationToken ct)
    {
        // Tọa độ crop được chuẩn hóa theo kích thước video gốc (0..1).
        // Làm tròn kích thước về số chẵn để tương thích định dạng yuv420p.
        static string N(double value) => value.ToString("0.######", System.Globalization.CultureInfo.InvariantCulture);
        string crop = $"crop=trunc(iw*{N(width)}/2)*2:trunc(ih*{N(height)}/2)*2:trunc(iw*{N(x)}/2)*2:trunc(ih*{N(y)}/2)*2";

        var args = new List<string>
        {
            "-y", "-hide_banner", "-nostdin", "-loglevel", "error",
            "-i", input,
            "-ss", N(start),
            "-t", N(duration),
            "-vf", crop,
            "-map", "0:v:0"
        };

        if (mute)
        {
            args.Add("-an");
        }
        else
        {
            args.Add("-map");
            args.Add("0:a?");
            args.Add("-c:a");
            args.Add("aac");
            args.Add("-b:a");
            args.Add("160k");
        }

        args.AddRange(new[]
        {
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart", output
        });

        try
        {
            var (code, _, stderr) = await RunAsync(args, ct);
            return (code == 0, stderr);
        }
        catch (Exception ex)
        {
            return (false, "Không chạy được FFmpeg: " + ex.Message);
        }
    }

    private async Task<(int code, string stdout, string stderr)> RunAsync(IEnumerable<string> args, CancellationToken ct)
    {
        var psi = new ProcessStartInfo
        {
            FileName = GetPath(),
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true,
            StandardOutputEncoding = Encoding.UTF8,
            StandardErrorEncoding = Encoding.UTF8
        };
        foreach (var a in args) psi.ArgumentList.Add(a);

        using var p = new Process { StartInfo = psi };
        p.Start();

        var outTask = p.StandardOutput.ReadToEndAsync();
        var errTask = p.StandardError.ReadToEndAsync();

        try
        {
            await p.WaitForExitAsync(ct);
        }
        catch (OperationCanceledException)
        {
            try { p.Kill(true); } catch { }
            throw;
        }

        var stdout = await outTask;
        var stderr = await errTask;
        if (stderr.Length > 4000) stderr = stderr[^4000..];
        return (p.ExitCode, stdout, stderr);
    }
}
