using Microsoft.AspNetCore.Mvc;
using SlicingApi.Models.Constants;

namespace SlicingApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CitiesController : ControllerBase
{
    [HttpGet("turkish-cities")]
    public ActionResult<IEnumerable<string>> GetTurkishCities()
        => Ok(TurkishCities.Cities);

    [HttpGet("validate/{cityName}")]
    public ActionResult<bool> ValidateCity(string cityName)
        => Ok(TurkishCities.IsValidCity(cityName));
} 