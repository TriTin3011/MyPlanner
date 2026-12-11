using Microsoft.AspNetCore.Mvc;
using MyPlanner.BLL.Features.Tasks;
using MyPlanner.Core.Dtos;

namespace MyPlanner.Api.Controllers;

[ApiController]
[Route("api/recurring")]
public class RecurringController(IRecurringService recurring) : ControllerBase
{
    [HttpGet]
    public Task<List<RecurringTaskDto>> List(CancellationToken ct) => recurring.ListAsync(ct);

    [HttpPost]
    [ProducesResponseType<RecurringTaskDto>(StatusCodes.Status201Created)]
    public async Task<ActionResult<RecurringTaskDto>> Create(SaveRecurringRequest req, CancellationToken ct)
    {
        var dto = await recurring.CreateAsync(req, ct);
        return Created($"/api/recurring/{dto.Id}", dto);
    }

    // Kéo thả trong modal Việc lặp lại. "reorder" không phải guid nên không đụng route "{id:guid}".
    [HttpPut("reorder")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Reorder(ReorderRequest req, CancellationToken ct)
    {
        await recurring.ReorderAsync(req.Ids, ct);
        return NoContent();
    }

    // ?today=YYYY-MM-DD (giờ client): có thì dọn việc tương lai chưa xong không còn khớp lịch mới.
    // Không bắt buộc để WPF/Flutter bản cũ vẫn gọi được (khi đó giữ nguyên việc đã sinh).
    [HttpPut("{id:guid}")]
    public Task<RecurringTaskDto> Update(Guid id, SaveRecurringRequest req, [FromQuery] DateOnly? today, CancellationToken ct) =>
        recurring.UpdateAsync(id, req, today, ct);

    // ?today=YYYY-MM-DD: có thì xoá luôn việc từ hôm nay trở đi chưa xong của quy tắc này.
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid id, [FromQuery] DateOnly? today, CancellationToken ct)
    {
        await recurring.DeleteAsync(id, today, ct);
        return NoContent();
    }

    // Sinh task từ quy tắc lặp cho khoảng [from, to]. Là POST vì có ghi dữ liệu (GET phải không có tác dụng phụ).
    // Idempotent: gọi lại nhiều lần không sinh trùng. FE gọi trước khi đọc /tasks của tuần đang xem.
    [HttpPost("materialize")]
    public async Task<ActionResult<CountDto>> Materialize(MaterializeRequest req, CancellationToken ct) =>
        new CountDto(await recurring.MaterializeAsync(req.From, req.To, req.Today, ct));
}
