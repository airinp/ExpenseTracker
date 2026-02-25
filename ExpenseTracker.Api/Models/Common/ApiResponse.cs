namespace ExpenseTracker.Api.Models.Common;

public class ApiResponse<T>
{
    public bool Success { get; set; }
    public string Message { get; set; }
    public T? Data { get; set; }
    public List<string> Errors { get; set; } = new();

    public ApiResponse(bool success, string message, T? data = default)
    {
        Success = success;
        Message = message;
        Data = data;
    }

    public ApiResponse(bool success, string message, T? data, List<string> errors)
    {
        Success = success;
        Message = message;
        Data = data;
        Errors = errors;
    }

    public static ApiResponse<T> SuccessResponse(T data, string message = "Operation successful")
    {
        return new ApiResponse<T>(true, message, data);
    }

    public static ApiResponse<T> ErrorResponse(string message, List<string>? errors = null)
    {
        return new ApiResponse<T>(false, message, default, errors ?? new List<string>());
    }

    public static ApiResponse<T> FailureResponse(string message, params string[] errors)
    {
        var errorList = errors != null && errors.Length > 0 ? new List<string>(errors) : new List<string>();
        return new ApiResponse<T>(false, message, default, errorList);
    }
}
