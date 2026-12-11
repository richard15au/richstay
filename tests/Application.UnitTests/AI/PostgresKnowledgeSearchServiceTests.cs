using RichStay.Application.Common.Interfaces;
using RichStay.Application.UnitTests.Common;
using RichStay.Domain.Entities;
using RichStay.Infrastructure.AI;
using RichStay.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using NUnit.Framework;
using Shouldly;

namespace RichStay.Application.UnitTests.AI;

public class PostgresKnowledgeSearchServiceTests
{
    private ApplicationDbContext _context = null!;

    [SetUp]
    public async Task Setup()
    {
        _context = TestDatabase.CreateContext();
        await SeedAsync();
    }

    [TearDown]
    public void TearDown()
    {
        _context.Dispose();
    }

    [Test]
    public async Task ShouldReturnCheckInPolicyOfTheRequestedProperty()
    {
        var citations = await SearchAsync("What time is check-in at Harbourview Penthouse?");

        citations.ShouldNotBeEmpty();
        citations[0].PropertyName.ShouldBe("Harbourview Penthouse");
        citations[0].PolicyType.ShouldBe("Check-in Policy");
        citations[0].Excerpt.ShouldContain("3:00 PM");
    }

    [Test]
    public async Task ShouldReturnCancellationPolicyOfTheRequestedProperty()
    {
        var citations = await SearchAsync("What is the cancellation policy for Bondi Beach Villa?");

        citations.ShouldNotBeEmpty();
        citations[0].PropertyName.ShouldBe("Bondi Beach Villa");
        citations[0].PolicyType.ShouldBe("Cancellation Policy");
        citations[0].Excerpt.ShouldContain("50% refund");
    }

    [Test]
    public async Task ShouldMatchOnPropertyCity()
    {
        var citations = await SearchAsync("Bondi");

        citations.ShouldNotBeEmpty();
        citations.ShouldAllBe(citation => citation.PropertyName == "Bondi Beach Villa");
    }

    [Test]
    public async Task ShouldReturnHouseRulesForPetQuestion()
    {
        var citations = await SearchAsync("Are pets allowed?");

        citations.ShouldNotBeEmpty();
        citations[0].PropertyName.ShouldBe("Harbourview Penthouse");
        citations[0].PolicyType.ShouldBe("House Rules");
        citations[0].Excerpt.ShouldContain("Pets welcome");
    }

    [Test]
    public async Task ShouldReturnCitationSourcePropertyId()
    {
        var harbourview = await _context.Properties.FirstAsync(property => property.Name == "Harbourview Penthouse");

        var citations = await SearchAsync("quiet hours");

        citations.ShouldNotBeEmpty();
        citations[0].PropertyId.ShouldBe(harbourview.Id);
    }

    [Test]
    public async Task ShouldRespectMaxResults()
    {
        var citations = await SearchAsync("Sydney", maxResults: 2);

        citations.Count.ShouldBe(2);
    }

    [Test]
    public async Task ShouldIgnoreInactiveProperties()
    {
        var citations = await SearchAsync("Retired Cottage");

        citations.ShouldBeEmpty();
    }

    [Test]
    public async Task ShouldIgnoreNonEmptyButUnmatchedQuery()
    {
        var citations = await SearchAsync("helicopter transfer");

        citations.ShouldBeEmpty();
    }

    [Test]
    public async Task ShouldReturnEmptyForStopWordOnlyQuery()
    {
        var citations = await SearchAsync("what is the");

        citations.ShouldBeEmpty();
    }

    [Test]
    public async Task ShouldReturnEmptyForEmptyQuery()
    {
        var citations = await SearchAsync("   ");

        citations.ShouldBeEmpty();
    }

    private Task<IReadOnlyList<PolicyCitation>> SearchAsync(string query, int maxResults = 4)
        => new PostgresKnowledgeSearchService(_context).SearchPoliciesAsync(query, maxResults, CancellationToken.None);

    private async Task SeedAsync()
    {
        _context.Properties.AddRange(
            new Property
            {
                Name = "Harbourview Penthouse",
                Location = "Sydney, Australia",
                CheckInPolicy = "Check-in from 3:00 PM. Photo ID is required at reception.",
                HouseRules = "No smoking. Quiet hours are 10 PM to 7 AM. Pets welcome by prior arrangement.",
                CancellationPolicy = "Free cancellation up to 48 hours before check-in.",
                IsActive = true
            },
            new Property
            {
                Name = "Bondi Beach Villa",
                Location = "Bondi Beach, Sydney",
                CheckInPolicy = "Check-in from 2:00 PM via smart lock.",
                HouseRules = "No parties. Parking for two cars. Wifi included.",
                CancellationPolicy = "50% refund when cancelled more than 7 days before arrival.",
                IsActive = true
            },
            new Property
            {
                Name = "Retired Cottage",
                Location = "Blue Mountains",
                CheckInPolicy = "Check-in from 4:00 PM.",
                HouseRules = "No smoking indoors and no pets.",
                CancellationPolicy = "Non-refundable.",
                IsActive = false
            });

        await _context.SaveChangesAsync();
    }
}
