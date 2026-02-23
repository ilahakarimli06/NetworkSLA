using Microsoft.Extensions.Logging;
using Moq;
using SlicingApi.Models;
using SlicingApi.Services;
using Xunit;

namespace SlicingApi.Tests;

public class NfInstanceSelectorTests
{
    private readonly Mock<INfInstanceConfigLoader> _mockConfigLoader;
    private readonly Mock<ILogger<NfInstanceSelector>> _mockLogger;
    private readonly NfInstanceSelector _selector;

    public NfInstanceSelectorTests()
    {
        _mockConfigLoader = new Mock<INfInstanceConfigLoader>();
        _mockLogger = new Mock<ILogger<NfInstanceSelector>>();
        _selector = new NfInstanceSelector(_mockConfigLoader.Object, _mockLogger.Object);
    }

    [Fact]
    public void Select_WithMatchingRule_ReturnsRuleNfInstances()
    {
        // Arrange
        var config = new SliceNfConfig
        {
            EMBB = new Dictionary<string, NfInstances>
            {
                ["videoStreaming"] = new NfInstances { AMF = 2, SMF = 2, UPF = 3 }
            }
        };

        _mockConfigLoader.Setup(x => x.GetConfig()).Returns(config);

        // Act
        var result = _selector.Select("eMBB", "videoStreaming");

        // Assert
        Assert.NotNull(result);
        Assert.Equal(2, result["AMF"]);
        Assert.Equal(2, result["SMF"]);
        Assert.Equal(3, result["UPF"]);
    }

    [Fact]
    public void Select_WithNoMatchingRule_ReturnsDefaultNfInstances()
    {
        // Arrange
        var config = new SliceNfConfig
        {
            EMBB = new Dictionary<string, NfInstances>
            {
                ["videoStreaming"] = new NfInstances { AMF = 2, SMF = 2, UPF = 3 }
            }
        };

        _mockConfigLoader.Setup(x => x.GetConfig()).Returns(config);

        // Act
        var result = _selector.Select("URLLC", "industrialAutomation");

        // Assert
        Assert.NotNull(result);
        Assert.Equal(1, result["AMF"]);
        Assert.Equal(1, result["SMF"]);
        Assert.Equal(1, result["UPF"]);
    }

    [Fact]
    public void Select_WithCaseInsensitiveMatching_ReturnsRuleNfInstances()
    {
        // Arrange
        var config = new SliceNfConfig
        {
            EMBB = new Dictionary<string, NfInstances>
            {
                ["videoStreaming"] = new NfInstances { AMF = 2, SMF = 2, UPF = 3 }
            }
        };

        _mockConfigLoader.Setup(x => x.GetConfig()).Returns(config);

        // Act
        var result = _selector.Select("embb", "videostreaming");

        // Assert
        Assert.NotNull(result);
        Assert.Equal(2, result["AMF"]);
        Assert.Equal(2, result["SMF"]);
        Assert.Equal(3, result["UPF"]);
    }

    [Fact]
    public void Select_WithNullSliceType_ReturnsDefaultNfInstances()
    {
        // Arrange
        var config = new SliceNfConfig
        {
            EMBB = new Dictionary<string, NfInstances>
            {
                ["videoStreaming"] = new NfInstances { AMF = 2, SMF = 2, UPF = 3 }
            }
        };

        _mockConfigLoader.Setup(x => x.GetConfig()).Returns(config);

        // Act
        var result = _selector.Select(null!, "videoStreaming");

        // Assert
        Assert.NotNull(result);
        Assert.Equal(1, result["AMF"]);
        Assert.Equal(1, result["SMF"]);
        Assert.Equal(1, result["UPF"]);
    }

    [Fact]
    public void Select_WithEmptySliceType_ReturnsDefaultNfInstances()
    {
        // Arrange
        var config = new SliceNfConfig
        {
            EMBB = new Dictionary<string, NfInstances>
            {
                ["videoStreaming"] = new NfInstances { AMF = 2, SMF = 2, UPF = 3 }
            }
        };

        _mockConfigLoader.Setup(x => x.GetConfig()).Returns(config);

        // Act
        var result = _selector.Select("", "videoStreaming");

        // Assert
        Assert.NotNull(result);
        Assert.Equal(1, result["AMF"]);
        Assert.Equal(1, result["SMF"]);
        Assert.Equal(1, result["UPF"]);
    }

    [Fact]
    public void Select_WithEmptyApplicationType_ReturnsDefaultNfInstances()
    {
        // Arrange
        var config = new SliceNfConfig
        {
            EMBB = new Dictionary<string, NfInstances>
            {
                ["videoStreaming"] = new NfInstances { AMF = 2, SMF = 2, UPF = 3 }
            }
        };

        _mockConfigLoader.Setup(x => x.GetConfig()).Returns(config);

        // Act
        var result = _selector.Select("eMBB", "");

        // Assert
        Assert.NotNull(result);
        Assert.Equal(1, result["AMF"]);
        Assert.Equal(1, result["SMF"]);
        Assert.Equal(1, result["UPF"]);
    }

    [Fact]
    public void Select_WithMultipleRules_ReturnsFirstMatchingRule()
    {
        // Arrange
        var config = new SliceNfConfig
        {
            EMBB = new Dictionary<string, NfInstances>
            {
                ["videoStreaming"] = new NfInstances { AMF = 2, SMF = 2, UPF = 3 },
                ["gaming"] = new NfInstances { AMF = 3, SMF = 3, UPF = 4 }
            }
        };

        _mockConfigLoader.Setup(x => x.GetConfig()).Returns(config);

        // Act
        var result = _selector.Select("eMBB", "videoStreaming");

        // Assert
        Assert.NotNull(result);
        Assert.Equal(2, result["AMF"]);
        Assert.Equal(2, result["SMF"]);
        Assert.Equal(3, result["UPF"]);
    }

    [Fact]
    public void Select_WithURLLCSliceType_ReturnsCorrectInstances()
    {
        // Arrange
        var config = new SliceNfConfig
        {
            URLLC = new Dictionary<string, NfInstances>
            {
                ["industrialAutomation"] = new NfInstances { AMF = 4, SMF = 4, UPF = 5 }
            }
        };

        _mockConfigLoader.Setup(x => x.GetConfig()).Returns(config);

        // Act
        var result = _selector.Select("URLLC", "industrialAutomation");

        // Assert
        Assert.NotNull(result);
        Assert.Equal(4, result["AMF"]);
        Assert.Equal(4, result["SMF"]);
        Assert.Equal(5, result["UPF"]);
    }

    [Fact]
    public void Select_WithMMTCSliceType_ReturnsCorrectInstances()
    {
        // Arrange
        var config = new SliceNfConfig
        {
            MMTC = new Dictionary<string, NfInstances>
            {
                ["smartMetering"] = new NfInstances { AMF = 1, SMF = 1, UPF = 2 }
            }
        };

        _mockConfigLoader.Setup(x => x.GetConfig()).Returns(config);

        // Act
        var result = _selector.Select("mMTC", "smartMetering");

        // Assert
        Assert.NotNull(result);
        Assert.Equal(1, result["AMF"]);
        Assert.Equal(1, result["SMF"]);
        Assert.Equal(2, result["UPF"]);
    }

    [Fact]
    public void Select_WithUnknownSliceType_ReturnsDefaultNfInstances()
    {
        // Arrange
        var config = new SliceNfConfig
        {
            EMBB = new Dictionary<string, NfInstances>
            {
                ["videoStreaming"] = new NfInstances { AMF = 2, SMF = 2, UPF = 3 }
            }
        };

        _mockConfigLoader.Setup(x => x.GetConfig()).Returns(config);

        // Act
        var result = _selector.Select("UnknownSlice", "videoStreaming");

        // Assert
        Assert.NotNull(result);
        Assert.Equal(1, result["AMF"]);
        Assert.Equal(1, result["SMF"]);
        Assert.Equal(1, result["UPF"]);
    }
} 