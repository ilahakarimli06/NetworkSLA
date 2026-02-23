using Microsoft.Extensions.Logging;
using Moq;
using SlicingApi.Models;
using SlicingApi.Models.Enums;
using SlicingApi.Repositories;
using SlicingApi.Services;
using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using Xunit;

namespace SlicingApi.Tests
{
    public class NetworkSliceServiceReassignTests
    {
        private readonly Mock<INetworkSliceRepository> _mockRepository;
        private readonly Mock<IResourceProfileService> _mockResourceProfileService;
        private readonly Mock<IResourceProfileNfCapacityService> _mockNfCapacityService;
        private readonly Mock<ISlaProfileService> _mockSlaProfileService;
        private readonly Mock<IMapper> _mockMapper;
        private readonly Mock<ILogger<NetworkSliceService>> _mockLogger;
        private readonly Mock<ITrafficProfileResolver> _mockTrafficProfileResolver;
        private readonly Mock<IChargingPolicyAssigner> _mockChargingPolicyAssigner;
        private readonly Mock<ISliceDefaultsHandler> _mockSliceDefaultsHandler;
        private readonly Mock<ISliceDifferentiatorGenerator> _mockSliceDifferentiatorGenerator;
        private readonly Mock<IApplicationPerformanceGuesser> _mockApplicationPerformanceGuesser;
        private readonly Mock<SlicingValidator> _mockSlicingValidator;
        private readonly NetworkSliceService _service;

        public NetworkSliceServiceReassignTests()
        {
            _mockRepository = new Mock<INetworkSliceRepository>();
            _mockResourceProfileService = new Mock<IResourceProfileService>();
            _mockNfCapacityService = new Mock<IResourceProfileNfCapacityService>();
            _mockSlaProfileService = new Mock<ISlaProfileService>();
            _mockMapper = new Mock<IMapper>();
            _mockLogger = new Mock<ILogger<NetworkSliceService>>();
            _mockTrafficProfileResolver = new Mock<ITrafficProfileResolver>();
            _mockChargingPolicyAssigner = new Mock<IChargingPolicyAssigner>();
            _mockSliceDefaultsHandler = new Mock<ISliceDefaultsHandler>();
            _mockSliceDifferentiatorGenerator = new Mock<ISliceDifferentiatorGenerator>();
            _mockApplicationPerformanceGuesser = new Mock<IApplicationPerformanceGuesser>();
            _mockSlicingValidator = new Mock<SlicingValidator>();

            _service = new NetworkSliceService(
                _mockRepository.Object,
                _mockResourceProfileService.Object,
                _mockNfCapacityService.Object,
                _mockSlaProfileService.Object,
                _mockMapper.Object,
                _mockLogger.Object,
                _mockTrafficProfileResolver.Object,
                _mockChargingPolicyAssigner.Object,
                _mockSliceDefaultsHandler.Object,
                _mockSliceDifferentiatorGenerator.Object,
                _mockApplicationPerformanceGuesser.Object,
                _mockSlicingValidator.Object);
        }

        [Fact]
        public async Task ReassignSlicesToProfileAsync_WithValidParameters_ShouldReassignSlices()
        {
            // Arrange
            var sliceIds = new List<Guid> { Guid.NewGuid(), Guid.NewGuid() };
            var newProfileId = Guid.NewGuid();
            var cancellationToken = CancellationToken.None;

            var slice1 = new NetworkSlice
            {
                Id = sliceIds[0],
                Name = "Test Slice 1",
                SlaProfileId = Guid.NewGuid(), // Old profile
                Status = Status.Active
            };

            var slice2 = new NetworkSlice
            {
                Id = sliceIds[1],
                Name = "Test Slice 2",
                SlaProfileId = Guid.NewGuid(), // Old profile
                Status = Status.Active
            };

            _mockSlaProfileService.Setup(x => x.ExistsAsync(newProfileId, cancellationToken))
                .ReturnsAsync(true);

            _mockRepository.Setup(x => x.GetByIdAsync(sliceIds[0], cancellationToken))
                .ReturnsAsync(slice1);
            _mockRepository.Setup(x => x.GetByIdAsync(sliceIds[1], cancellationToken))
                .ReturnsAsync(slice2);

            // Act
            await _service.ReassignSlicesToProfileAsync(sliceIds, newProfileId, cancellationToken);

            // Assert
            Assert.Equal(newProfileId, slice1.SlaProfileId);
            Assert.Equal(newProfileId, slice2.SlaProfileId);
            Assert.True(slice1.UpdatedAt > DateTime.UtcNow.AddSeconds(-1));
            Assert.True(slice2.UpdatedAt > DateTime.UtcNow.AddSeconds(-1));

            _mockRepository.Verify(x => x.UpdateAsync(slice1, cancellationToken), Times.Once);
            _mockRepository.Verify(x => x.UpdateAsync(slice2, cancellationToken), Times.Once);
        }

        [Fact]
        public async Task ReassignSlicesToProfileAsync_WithEmptySliceIds_ShouldThrowArgumentException()
        {
            // Arrange
            var sliceIds = new List<Guid>();
            var newProfileId = Guid.NewGuid();
            var cancellationToken = CancellationToken.None;

            // Act & Assert
            await Assert.ThrowsAsync<ArgumentException>(() =>
                _service.ReassignSlicesToProfileAsync(sliceIds, newProfileId, cancellationToken));
        }

        [Fact]
        public async Task ReassignSlicesToProfileAsync_WithNullSliceIds_ShouldThrowArgumentException()
        {
            // Arrange
            List<Guid> sliceIds = null!;
            var newProfileId = Guid.NewGuid();
            var cancellationToken = CancellationToken.None;

            // Act & Assert
            await Assert.ThrowsAsync<ArgumentException>(() =>
                _service.ReassignSlicesToProfileAsync(sliceIds, newProfileId, cancellationToken));
        }

        [Fact]
        public async Task ReassignSlicesToProfileAsync_WithEmptyNewProfileId_ShouldThrowArgumentException()
        {
            // Arrange
            var sliceIds = new List<Guid> { Guid.NewGuid() };
            var newProfileId = Guid.Empty;
            var cancellationToken = CancellationToken.None;

            // Act & Assert
            await Assert.ThrowsAsync<ArgumentException>(() =>
                _service.ReassignSlicesToProfileAsync(sliceIds, newProfileId, cancellationToken));
        }

        [Fact]
        public async Task ReassignSlicesToProfileAsync_WithNonExistentProfile_ShouldThrowArgumentException()
        {
            // Arrange
            var sliceIds = new List<Guid> { Guid.NewGuid() };
            var newProfileId = Guid.NewGuid();
            var cancellationToken = CancellationToken.None;

            _mockSlaProfileService.Setup(x => x.ExistsAsync(newProfileId, cancellationToken))
                .ReturnsAsync(false);

            // Act & Assert
            var exception = await Assert.ThrowsAsync<ArgumentException>(() =>
                _service.ReassignSlicesToProfileAsync(sliceIds, newProfileId, cancellationToken));

            Assert.Contains($"SLA profile with ID {newProfileId} does not exist", exception.Message);
        }

        [Fact]
        public async Task ReassignSlicesToProfileAsync_WithNonExistentSlice_ShouldLogWarningAndContinue()
        {
            // Arrange
            var sliceIds = new List<Guid> { Guid.NewGuid(), Guid.NewGuid() };
            var newProfileId = Guid.NewGuid();
            var cancellationToken = CancellationToken.None;

            var slice1 = new NetworkSlice
            {
                Id = sliceIds[0],
                Name = "Test Slice 1",
                SlaProfileId = Guid.NewGuid(),
                Status = Status.Active
            };

            _mockSlaProfileService.Setup(x => x.ExistsAsync(newProfileId, cancellationToken))
                .ReturnsAsync(true);

            _mockRepository.Setup(x => x.GetByIdAsync(sliceIds[0], cancellationToken))
                .ReturnsAsync(slice1);
            _mockRepository.Setup(x => x.GetByIdAsync(sliceIds[1], cancellationToken))
                .ReturnsAsync((NetworkSlice?)null);

            // Act
            await _service.ReassignSlicesToProfileAsync(sliceIds, newProfileId, cancellationToken);

            // Assert
            Assert.Equal(newProfileId, slice1.SlaProfileId);
            _mockRepository.Verify(x => x.UpdateAsync(slice1, cancellationToken), Times.Once);
            _mockRepository.Verify(x => x.UpdateAsync(It.IsAny<NetworkSlice>(), cancellationToken), Times.Once);
        }
    }
}
